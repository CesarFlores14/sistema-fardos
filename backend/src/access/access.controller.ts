import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { Acceso } from '../entities/entities';

@ApiTags('accesos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrador')
@Controller('accesos')
export class AccessController {
  constructor(@InjectRepository(Acceso) private readonly accesses: Repository<Acceso>) {}

  @Get()
  async list() {
    const rows = await this.accesses.find({ order: { fecha: 'DESC', id: 'DESC' }, take: 1000 });
    return rows.map((row) => ({
      id: row.id, usuario: row.nombreUsuario, evento: row.evento,
      ip: row.ip, navegador: row.navegador, fecha: row.fecha.toISOString(),
    }));
  }
}

