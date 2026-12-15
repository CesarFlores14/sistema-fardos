import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, UserContext } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CompraDto, CrearFardoDto, EditarFardoDto, TransferenciaDto, VentaDto } from './inventory.dto';
import { InventoryService } from './inventory.service';

@ApiTags('inventario')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('fardos')
  @ApiOperation({ summary: 'Lista fardos activos; administradores pueden incluir inactivos' })
  listBundles(@CurrentUser() user: UserContext, @Query('incluirInactivos') includeInactive?: string) {
    return this.inventory.listarFardos(user.rol === 'administrador' && includeInactive === 'true');
  }

  @Post('fardos')
  createBundle(@Body() dto: CrearFardoDto, @CurrentUser() user: UserContext) { return this.inventory.crearFardo(dto, user); }

  @Patch('fardos/:id') @Roles('administrador')
  updateBundle(@Param('id', ParseIntPipe) id: number, @Body() dto: EditarFardoDto) { return this.inventory.editarFardo(id, dto); }

  @Patch('fardos/:id/desactivar') @Roles('administrador')
  deactivateBundle(@Param('id', ParseIntPipe) id: number) { return this.inventory.setFardoActivo(id, false); }

  @Patch('fardos/:id/activar') @Roles('administrador')
  reactivateBundle(@Param('id', ParseIntPipe) id: number) { return this.inventory.setFardoActivo(id, true); }

  @Get('compras') @Roles('administrador')
  listPurchases() { return this.inventory.listarCompras(); }

  @Post('compras') @Roles('administrador')
  createPurchase(@Body() dto: CompraDto, @CurrentUser() user: UserContext) { return this.inventory.crearCompra(dto, user); }

  @Get('ventas')
  listSales(@Query('desde') desde?: string, @Query('hasta') hasta?: string) { return this.inventory.listarVentas(desde, hasta); }

  @Post('ventas')
  createSale(@Body() dto: VentaDto, @CurrentUser() user: UserContext) { return this.inventory.vender(dto, user); }

  @Get('movimientos')
  listMovements() { return this.inventory.listarMovimientos(); }

  @Post('movimientos/transferencias')
  transfer(@Body() dto: TransferenciaDto, @CurrentUser() user: UserContext) { return this.inventory.transferir(dto, user); }

  @Get('estadisticas/resumen')
  summary() { return this.inventory.resumen(); }

  @Get('estadisticas/ventas-mensuales')
  monthlySales(@Query('meses') months?: string) { return this.inventory.ventasMensuales(Number(months ?? 6)); }
}

