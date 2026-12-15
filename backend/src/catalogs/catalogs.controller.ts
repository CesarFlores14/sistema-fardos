import { BadRequestException, Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { CurrentUser, UserContext } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { Categoria, Deposito, EstadoFardo, Fardo } from '../entities/entities';
import { CategoriaDto, DepositoDto } from '../inventory/inventory.dto';

function isUniqueViolation(error: unknown) {
  return !!error && typeof error === 'object' && 'code' in error && error.code === '23505';
}

@ApiTags('categorías')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categorias')
export class CategoriasController {
  constructor(@InjectRepository(Categoria) private readonly repo: Repository<Categoria>) {}

  @Get()
  list(@CurrentUser() user: UserContext, @Query('incluirInactivas') includeInactive?: string) {
    const where = user.rol === 'administrador' && includeInactive === 'true' ? {} : { activo: true };
    return this.repo.find({ where, order: { nombre: 'ASC' } }).then((rows) => rows.map(({ id, nombre, descripcion, activo }) => ({ id, nombre, descripcion, activo })));
  }

  @Post() @Roles('administrador')
  async create(@Body() dto: CategoriaDto) {
    try { return await this.repo.save(this.repo.create({ nombre: dto.nombre.trim(), descripcion: dto.descripcion?.trim() ?? '', activo: true })); }
    catch (error) { if (isUniqueViolation(error)) throw new BadRequestException('Ya existe una categoría con ese nombre.'); throw error; }
  }

  @Put(':id') @Roles('administrador')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: CategoriaDto) {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new BadRequestException('No se encontró la categoría.');
    item.nombre = dto.nombre.trim(); item.descripcion = dto.descripcion?.trim() ?? '';
    try { return await this.repo.save(item); }
    catch (error) { if (isUniqueViolation(error)) throw new BadRequestException('Ya existe una categoría con ese nombre.'); throw error; }
  }

  @Patch(':id/desactivar') @Roles('administrador')
  async deactivate(@Param('id', ParseIntPipe) id: number) { return this.setActivo(id, false); }
  @Patch(':id/activar') @Roles('administrador')
  async reactivate(@Param('id', ParseIntPipe) id: number) { return this.setActivo(id, true); }

  private async setActivo(id: number, activo: boolean) {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new BadRequestException('No se encontró la categoría.');
    item.activo = activo;
    return this.repo.save(item);
  }
}

@ApiTags('depósitos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('depositos')
export class DepositosController {
  constructor(
    @InjectRepository(Deposito) private readonly repo: Repository<Deposito>,
    @InjectRepository(Fardo) private readonly bundles: Repository<Fardo>,
  ) {}

  @Get()
  list(@CurrentUser() user: UserContext, @Query('incluirInactivos') includeInactive?: string) {
    const where = user.rol === 'administrador' && includeInactive === 'true' ? {} : { activo: true };
    return this.repo.find({ where, order: { nombre: 'ASC' } }).then((rows) => rows.map(({ id, nombre, direccion, activo }) => ({ id, nombre, direccion, activo })));
  }

  @Post() @Roles('administrador')
  async create(@Body() dto: DepositoDto) {
    try { return await this.repo.save(this.repo.create({ nombre: dto.nombre.trim(), direccion: dto.direccion?.trim() ?? '', activo: true })); }
    catch (error) { if (isUniqueViolation(error)) throw new BadRequestException('Ya existe un depósito con ese nombre.'); throw error; }
  }

  @Put(':id') @Roles('administrador')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: DepositoDto) {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new BadRequestException('No se encontró el depósito.');
    item.nombre = dto.nombre.trim(); item.direccion = dto.direccion?.trim() ?? '';
    try { return await this.repo.save(item); }
    catch (error) { if (isUniqueViolation(error)) throw new BadRequestException('Ya existe un depósito con ese nombre.'); throw error; }
  }

  @Patch(':id/desactivar') @Roles('administrador')
  async deactivate(@Param('id', ParseIntPipe) id: number) {
    const stock = await this.bundles.countBy({ deposito: { id }, activo: true, estado: EstadoFardo.DISPONIBLE });
    if (stock > 0) throw new BadRequestException(`El depósito todavía contiene ${stock} fardo(s) disponibles.`);
    return this.setActivo(id, false);
  }
  @Patch(':id/activar') @Roles('administrador')
  async reactivate(@Param('id', ParseIntPipe) id: number) { return this.setActivo(id, true); }

  private async setActivo(id: number, activo: boolean) {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new BadRequestException('No se encontró el depósito.');
    item.activo = activo;
    return this.repo.save(item);
  }
}

