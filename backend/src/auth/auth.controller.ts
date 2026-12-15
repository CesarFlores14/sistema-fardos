import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { ActualizarUsuarioDto, CrearUsuarioDto, LoginDto, RestablecerContrasenaDto, SolicitarRecuperacionDto } from './auth.dto';
import { CurrentUser, UserContext } from './current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles, RolesGuard } from './roles.guard';

@ApiTags('autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login') @ApiOperation({ summary: 'Inicia sesión luego de verificar hCaptcha' })
  login(@Body() dto: LoginDto, @Req() request: Request) { return this.auth.login(dto, request); }

  @Post('logout') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  logout(@CurrentUser() user: UserContext, @Req() request: Request) { return this.auth.logout(user, request); }

  @Get('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  me(@CurrentUser() user: UserContext) { return user; }

  @Post('forgot-password') @ApiOperation({ summary: 'Envía un enlace de recuperación si la cuenta existe' })
  forgot(@Body() dto: SolicitarRecuperacionDto) { return this.auth.solicitarRecuperacion(dto); }

  @Post('reset-password') @ApiOperation({ summary: 'Cambia la contraseña con un token de un solo uso' })
  reset(@Body() dto: RestablecerContrasenaDto) { return this.auth.restablecerContrasena(dto); }

  @Post('users') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('administrador') @ApiBearerAuth()
  createUser(@Body() dto: CrearUsuarioDto) { return this.auth.crearUsuario(dto); }

  @Get('users') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('administrador') @ApiBearerAuth()
  listUsers(@Query('incluirInactivos') includeInactive?: string) { return this.auth.listarUsuarios(includeInactive === 'true'); }

  @Put('users/:id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('administrador') @ApiBearerAuth()
  updateUser(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarUsuarioDto, @CurrentUser() actor: UserContext) {
    return this.auth.actualizarUsuario(id, dto, actor);
  }

  @Patch('users/:id/desactivar') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('administrador') @ApiBearerAuth()
  deactivateUser(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: UserContext) { return this.auth.cambiarEstadoUsuario(id, false, actor); }

  @Patch('users/:id/activar') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('administrador') @ApiBearerAuth()
  reactivateUser(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: UserContext) { return this.auth.cambiarEstadoUsuario(id, true, actor); }
}

