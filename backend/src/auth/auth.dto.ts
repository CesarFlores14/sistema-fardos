import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Rol } from '../entities/entities';

export class LoginDto {
  @IsString() @IsNotEmpty() @MaxLength(254) usuarioOCorreo: string;
  @IsString() @MinLength(1) @MaxLength(128) contrasena: string;
  @IsString() @IsNotEmpty() @MaxLength(4096) captchaToken: string;
}

export class SolicitarRecuperacionDto {
  @IsString() @IsNotEmpty() @MaxLength(254) usuarioOCorreo: string;
}

export class RestablecerContrasenaDto {
  @IsString() @IsNotEmpty() @MaxLength(256) token: string;
  @IsString() @MinLength(8) @MaxLength(128) contrasena: string;
}

export class CrearUsuarioDto {
  @IsString() @MinLength(2) @MaxLength(120) nombre: string;
  @IsString() @MinLength(4) @MaxLength(20) @Matches(/^[a-zA-Z0-9_.]+$/) usuario: string;
  @IsEmail() @MaxLength(254) correo: string;
  @IsString() @MinLength(10) @MaxLength(128) contrasena: string;
  @IsOptional() @IsEnum(Rol) rol?: Rol;
}

export class ActualizarUsuarioDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) nombre?: string;
  @IsOptional() @IsEmail() @MaxLength(254) correo?: string;
  @IsOptional() @IsEnum(Rol) rol?: Rol;
}

