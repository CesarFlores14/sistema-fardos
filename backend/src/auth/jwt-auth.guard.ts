import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { Usuario } from '../entities/entities';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, @InjectRepository(Usuario) private readonly users: Repository<Usuario>) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('Inicia sesión para continuar.');
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number }>(token);
      const user = await this.users.findOne({ where: { id: payload.sub, activo: true } });
      if (!user) throw new UnauthorizedException('La sesión ya no está activa.');
      request.user = { id: user.id, nombre: user.nombre, usuario: user.usuario, correo: user.correo, rol: user.rol };
      return true;
    } catch {
      throw new UnauthorizedException('La sesión expiró o no es válida.');
    }
  }
}

