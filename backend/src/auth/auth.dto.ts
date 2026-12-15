import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Rol } from '../entities/entities';

export class LoginDto {
  @ApiProperty({ description: 'Nombre de usuario o correo registrado.', example: 'admin', maxLength: 254 })
  @IsString() @IsNotEmpty() @MaxLength(254) usuarioOCorreo: string;
  @ApiProperty({ description: 'Contraseña de la cuenta.', example: 'EjemploSeguro1406!', minLength: 1, maxLength: 128, writeOnly: true })
  @IsString() @MinLength(1) @MaxLength(128) contrasena: string;
  @ApiProperty({ description: 'Token generado por el widget hCaptcha.', example: 'token-hcaptcha', maxLength: 4096, writeOnly: true })
  @IsString() @IsNotEmpty() @MaxLength(4096) captchaToken: string;
}

export class SolicitarRecuperacionDto {
  @ApiProperty({ description: 'Usuario o correo asociado a la cuenta.', example: 'cesar@example.com', maxLength: 254 })
  @IsString() @IsNotEmpty() @MaxLength(254) usuarioOCorreo: string;
}

export class RestablecerContrasenaDto {
  @ApiProperty({ description: 'Token de un solo uso enviado al correo; vence en 30 minutos.', example: 'token-de-recuperacion', maxLength: 256, writeOnly: true })
  @IsString() @IsNotEmpty() @MaxLength(256) token: string;
  @ApiProperty({ description: 'Nueva contraseña. Se exige una contraseña al menos intermedia.', example: 'NuevaClave1406!', minLength: 8, maxLength: 128, writeOnly: true })
  @IsString() @MinLength(8) @MaxLength(128) contrasena: string;
}

export class CrearUsuarioDto {
  @ApiProperty({ description: 'Nombre que se mostrará en el sistema.', example: 'María López', minLength: 2, maxLength: 120 })
  @IsString() @MinLength(2) @MaxLength(120) nombre: string;
  @ApiProperty({ description: 'Identificador único: letras, números, punto o guion bajo.', example: 'maria.lopez', minLength: 4, maxLength: 20, pattern: '^[a-zA-Z0-9_.]+$' })
  @IsString() @MinLength(4) @MaxLength(20) @Matches(/^[a-zA-Z0-9_.]+$/) usuario: string;
  @ApiProperty({ description: 'Correo único de la cuenta.', example: 'maria@example.com', maxLength: 254, format: 'email' })
  @IsEmail() @MaxLength(254) correo: string;
  @ApiProperty({ description: 'Contraseña inicial; se almacena con hash Argon2id.', example: 'ClaveFuerte2026!', minLength: 10, maxLength: 128, writeOnly: true })
  @IsString() @MinLength(10) @MaxLength(128) contrasena: string;
  @ApiPropertyOptional({ description: 'Rol asignado. Si se omite, se crea como empleado.', enum: Rol, example: Rol.EMPLEADO })
  @IsOptional() @IsEnum(Rol) rol?: Rol;
}

export class ActualizarUsuarioDto {
  @ApiPropertyOptional({ description: 'Nombre visible actualizado.', example: 'María López', minLength: 2, maxLength: 120 })
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) nombre?: string;
  @ApiPropertyOptional({ description: 'Correo único actualizado.', example: 'maria.nueva@example.com', maxLength: 254, format: 'email' })
  @IsOptional() @IsEmail() @MaxLength(254) correo?: string;
  @ApiPropertyOptional({ description: 'Nuevo rol de la cuenta.', enum: Rol, example: Rol.EMPLEADO })
  @IsOptional() @IsEnum(Rol) rol?: Rol;
}
