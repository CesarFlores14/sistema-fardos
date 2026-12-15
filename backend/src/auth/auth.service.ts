import { BadRequestException, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { Request } from 'express';
import * as nodemailer from 'nodemailer';
import { Repository } from 'typeorm';
import { Acceso, EventoAcceso, RestablecimientoContrasena, Rol, Usuario } from '../entities/entities';
import { ActualizarUsuarioDto, CrearUsuarioDto, LoginDto, RestablecerContrasenaDto, SolicitarRecuperacionDto } from './auth.dto';
import { UserContext } from './current-user.decorator';

const GENERIC_RECOVERY_MESSAGE = 'Si la cuenta existe, recibirás un correo con los pasos para recuperar el acceso.';

function nivelContrasena(value: string): 'débil' | 'intermedia' | 'fuerte' {
  let score = 0;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value)) score++;
  if (/[A-Z]/.test(value)) score++;
  if (/[0-9]/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  return score >= 5 ? 'fuerte' : score >= 3 ? 'intermedia' : 'débil';
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly maxAttempts: number;
  private readonly lockMinutes: number;

  constructor(
    @InjectRepository(Usuario) private readonly users: Repository<Usuario>,
    @InjectRepository(Acceso) private readonly accesses: Repository<Acceso>,
    @InjectRepository(RestablecimientoContrasena) private readonly resets: Repository<RestablecimientoContrasena>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    this.maxAttempts = Number(config.get('LOGIN_MAX_ATTEMPTS', 3));
    this.lockMinutes = Number(config.get('LOGIN_LOCK_MINUTES', 5));
  }

  private async verificarCaptcha(token: string, ip: string): Promise<void> {
    const secret = this.config.get<string>('HCAPTCHA_SECRET_KEY');
    if (!secret) throw new ServiceUnavailableException('El CAPTCHA no está configurado.');
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const sitekey = this.config.get<string>('HCAPTCHA_SITE_KEY');
    if (sitekey) body.set('sitekey', sitekey);
    try {
      const response = await fetch('https://api.hcaptcha.com/siteverify', {
        method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: AbortSignal.timeout(6000),
      });
      const result = await response.json() as { success?: boolean };
      if (!response.ok || !result.success) throw new UnauthorizedException('Completa nuevamente la verificación visual.');
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new ServiceUnavailableException('No se pudo verificar el CAPTCHA. Inténtalo de nuevo.');
    }
  }

  private async registrarAcceso(usuario: Usuario | null, identificador: string, evento: EventoAcceso, request: Request) {
    const ip = request.ip ?? request.socket.remoteAddress ?? 'desconocida';
    const navegador = request.headers['user-agent']?.slice(0, 300) ?? 'Desconocido';
    await this.accesses.save(this.accesses.create({
      usuario, nombreUsuario: usuario?.usuario ?? identificador.slice(0, 120), evento, ip: ip.slice(0, 64), navegador,
    }));
  }

  async login(dto: LoginDto, request: Request) {
    const identificador = dto.usuarioOCorreo.trim().toLowerCase();
    const user = await this.users.createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('LOWER(user.usuario) = :identificador OR LOWER(user.correo) = :identificador', { identificador })
      .getOne();

    await this.verificarCaptcha(dto.captchaToken, request.ip ?? request.socket.remoteAddress ?? '');
    if (!user || !user.activo) {
      await this.registrarAcceso(user ?? null, identificador, EventoAcceso.INTENTO_FALLIDO, request);
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }
    if (user.bloqueadoHasta && user.bloqueadoHasta > new Date()) {
      await this.registrarAcceso(user, identificador, EventoAcceso.INTENTO_FALLIDO, request);
      throw new UnauthorizedException(`Cuenta bloqueada temporalmente. Intenta después de ${user.bloqueadoHasta.toISOString()}.`);
    }

    const valid = await argon2.verify(user.passwordHash, dto.contrasena).catch(() => false);
    if (!valid) {
      await this.users.increment({ id: user.id }, 'intentosFallidos', 1);
      const updatedUser = await this.users.findOneByOrFail({ id: user.id });
      if (updatedUser.intentosFallidos >= this.maxAttempts) {
        updatedUser.intentosFallidos = 0;
        updatedUser.bloqueadoHasta = new Date(Date.now() + this.lockMinutes * 60_000);
        await this.users.save(updatedUser);
      }
      await this.registrarAcceso(user, identificador, EventoAcceso.INTENTO_FALLIDO, request);
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    user.intentosFallidos = 0;
    user.bloqueadoHasta = null;
    await this.users.save(user);
    await this.registrarAcceso(user, identificador, EventoAcceso.INGRESO, request);
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return { accessToken, usuario: this.usuarioPublico(user) };
  }

  async logout(user: UserContext, request: Request) {
    const entity = await this.users.findOne({ where: { id: user.id } });
    await this.registrarAcceso(entity, user.usuario, EventoAcceso.SALIDA, request);
    return { ok: true };
  }

  async solicitarRecuperacion(dto: SolicitarRecuperacionDto) {
    const identifier = dto.usuarioOCorreo.trim().toLowerCase();
    const user = await this.users.createQueryBuilder('user')
      .where('LOWER(user.usuario) = :identifier OR LOWER(user.correo) = :identifier', { identifier })
      .andWhere('user.activo = :active', { active: true }).getOne();
    if (!user) return { mensaje: GENERIC_RECOVERY_MESSAGE };

    const resendApiKey = this.config.get<string>('RESEND_API_KEY');
    const emailJsService = this.config.get<string>('EMAILJS_SERVICE_ID');
    const emailJsTemplate = this.config.get<string>('EMAILJS_TEMPLATE_ID');
    const emailJsPublicKey = this.config.get<string>('EMAILJS_PUBLIC_KEY');
    const emailJsPrivateKey = this.config.get<string>('EMAILJS_PRIVATE_KEY');
    const host = this.config.get<string>('MAIL_HOST');
    const mailUser = this.config.get<string>('MAIL_USER');
    const mailPassword = this.config.get<string>('MAIL_PASSWORD');

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    await this.resets.createQueryBuilder().update(RestablecimientoContrasena).set({ usadoEn: new Date() })
      .where('usuario_id = :userId AND usado_en IS NULL', { userId: user.id }).execute();
    await this.resets.save(this.resets.create({ usuario: user, tokenHash, expiraEn: new Date(Date.now() + 30 * 60_000), usadoEn: null }));

    const baseUrl = this.config.get<string>('PASSWORD_RESET_BASE_URL', 'http://localhost:5173/restablecer-contrasena');
    const link = `${baseUrl}?token=${encodeURIComponent(rawToken)}`;
    const from = this.config.get<string>('MAIL_FROM', mailUser ?? 'Sistema de Fardos <onboarding@resend.dev>');
    const subject = 'Recuperación de acceso · Sistema de Fardos';
    const text = `Solicitaste cambiar tu contraseña. Abre este enlace antes de 30 minutos: ${link}\nSi no fuiste tú, ignora este mensaje.`;
    try {
      if (emailJsService && emailJsTemplate && emailJsPublicKey && emailJsPrivateKey) {
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: emailJsService, template_id: emailJsTemplate, user_id: emailJsPublicKey,
            accessToken: emailJsPrivateKey,
            // The EmailJS template's recipient field is named `email`.
            // Keep `to_email` as an alias for templates created from the earlier setup guide.
            template_params: { email: user.correo, to_email: user.correo, to_name: user.nombre, reset_link: link, app_name: 'Sistema de Fardos' },
          }), signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) this.logger.error(`EmailJS rechazó el correo de recuperación (HTTP ${response.status}).`);
      } else if (resendApiKey) {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST', headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from, to: [user.correo], subject, text }), signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) this.logger.error(`El proveedor HTTPS rechazó el correo de recuperación (HTTP ${response.status}).`);
      } else if (host && mailUser && mailPassword) {
        const port = Number(this.config.get('MAIL_PORT', 587));
        const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user: mailUser, pass: mailPassword } });
        await transport.sendMail({ from, to: user.correo, subject, text });
      } else {
        this.logger.warn('Se solicitó recuperación pero falta configurar EmailJS, Resend o SMTP.');
      }
    } catch (error) {
      this.logger.error('No se pudo enviar el correo de recuperación.', error instanceof Error ? error.stack : String(error));
    }
    return { mensaje: GENERIC_RECOVERY_MESSAGE };
  }

  async restablecerContrasena(dto: RestablecerContrasenaDto) {
    if (nivelContrasena(dto.contrasena) === 'débil') throw new BadRequestException('La contraseña es débil. Usa al menos 12 caracteres y combina mayúsculas, minúsculas, números y símbolos.');
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    return this.resets.manager.transaction(async (manager) => {
      const reset = await manager.getRepository(RestablecimientoContrasena).createQueryBuilder('reset')
        .innerJoinAndSelect('reset.usuario', 'usuario')
        .where('reset.tokenHash = :tokenHash AND reset.usadoEn IS NULL AND reset.expiraEn > :now', { tokenHash, now: new Date() })
        .setLock('pessimistic_write').getOne();
      if (!reset) throw new BadRequestException('El enlace venció o ya fue utilizado. Solicita uno nuevo.');
      const passwordHash = await argon2.hash(dto.contrasena, { type: argon2.argon2id });
      await manager.getRepository(Usuario).update(reset.usuario.id, { passwordHash, intentosFallidos: 0, bloqueadoHasta: null });
      reset.usadoEn = new Date();
      await manager.getRepository(RestablecimientoContrasena).save(reset);
      await manager.getRepository(RestablecimientoContrasena).createQueryBuilder().update(RestablecimientoContrasena).set({ usadoEn: new Date() })
        .where('usuario_id = :userId AND usado_en IS NULL', { userId: reset.usuario.id }).execute();
      return { ok: true };
    });
  }

  async crearUsuario(dto: CrearUsuarioDto) {
    if (nivelContrasena(dto.contrasena) === 'débil') throw new BadRequestException('La contraseña debe ser al menos intermedia.');
    const username = dto.usuario.trim().toLowerCase();
    const email = dto.correo.trim().toLowerCase();
    const exists = await this.users.findOne({ where: [{ usuario: username }, { correo: email }] });
    if (exists) throw new BadRequestException('El usuario o correo ya está registrado.');
    const passwordHash = await argon2.hash(dto.contrasena, { type: argon2.argon2id });
    const user = await this.users.save(this.users.create({ nombre: dto.nombre.trim(), usuario: username, correo: email, passwordHash, rol: dto.rol ?? Rol.EMPLEADO, activo: true }));
    return this.usuarioPublico(user);
  }

  async listarUsuarios(incluirInactivos: boolean) {
    const rows = await this.users.find({ where: incluirInactivos ? {} : { activo: true }, order: { nombre: 'ASC' } });
    return rows.map((row) => this.usuarioPublico(row));
  }

  async actualizarUsuario(id: number, dto: ActualizarUsuarioDto, actor: UserContext) {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new BadRequestException('No se encontró el usuario.');
    if (dto.rol && dto.rol !== Rol.ADMINISTRADOR && user.rol === Rol.ADMINISTRADOR) {
      const admins = await this.users.countBy({ rol: Rol.ADMINISTRADOR, activo: true });
      if (admins <= 1) throw new BadRequestException('Debe quedar al menos un administrador activo.');
      if (actor.id === id) throw new BadRequestException('No puedes quitarte tu propio permiso de administrador.');
    }
    if (dto.nombre !== undefined) user.nombre = dto.nombre.trim();
    if (dto.correo !== undefined) user.correo = dto.correo.trim().toLowerCase();
    if (dto.rol !== undefined) user.rol = dto.rol;
    try { return this.usuarioPublico(await this.users.save(user)); }
    catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') throw new BadRequestException('Ese correo ya está registrado.');
      throw error;
    }
  }

  async cambiarEstadoUsuario(id: number, activo: boolean, actor: UserContext) {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new BadRequestException('No se encontró el usuario.');
    if (!activo && actor.id === id) throw new BadRequestException('No puedes desactivar tu propia cuenta.');
    if (!activo && user.rol === Rol.ADMINISTRADOR && user.activo) {
      const admins = await this.users.countBy({ rol: Rol.ADMINISTRADOR, activo: true });
      if (admins <= 1) throw new BadRequestException('Debe quedar al menos un administrador activo.');
    }
    user.activo = activo;
    return this.usuarioPublico(await this.users.save(user));
  }

  usuarioPublico(user: Usuario) {
    return { id: user.id, nombre: user.nombre, usuario: user.usuario, correo: user.correo, rol: user.rol, activo: user.activo };
  }
}
