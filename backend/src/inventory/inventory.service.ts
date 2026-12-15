import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Categoria, Compra, Deposito, EstadoFardo, Fardo, Movimiento, TipoMovimiento, Usuario } from '../entities/entities';
import { CompraDto, CrearFardoDto, EditarFardoDto, TransferenciaDto, VentaDto } from './inventory.dto';
import { UserContext } from '../auth/current-user.decorator';

@Injectable()
export class InventoryService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Categoria) private readonly categories: Repository<Categoria>,
    @InjectRepository(Deposito) private readonly depots: Repository<Deposito>,
    @InjectRepository(Fardo) private readonly bundles: Repository<Fardo>,
    @InjectRepository(Compra) private readonly purchases: Repository<Compra>,
    @InjectRepository(Movimiento) private readonly movements: Repository<Movimiento>,
    @InjectRepository(Usuario) private readonly users: Repository<Usuario>,
  ) {}

  private async validarFechaNoFutura(fecha: string) {
    const today = new Date().toISOString().slice(0, 10);
    if (fecha > today) throw new BadRequestException('La fecha no puede ser futura.');
  }

  private codigo(id: number) { return `FAR-${String(id).padStart(3, '0')}`; }

  async crearFardo(dto: CrearFardoDto, actor: UserContext) {
    await this.validarFechaNoFutura(dto.fechaCompra);
    return this.dataSource.transaction(async (manager) => {
      const [categoria, deposito, usuario] = await Promise.all([
        manager.getRepository(Categoria).findOneBy({ id: dto.categoriaId, activo: true }),
        manager.getRepository(Deposito).findOneBy({ id: dto.depositoId, activo: true }),
        manager.getRepository(Usuario).findOneBy({ id: actor.id, activo: true }),
      ]);
      if (!categoria) throw new BadRequestException('La categoría no existe o está desactivada.');
      if (!deposito) throw new BadRequestException('El depósito no existe o está desactivado.');
      if (!usuario) throw new NotFoundException('No se encontró el usuario de la sesión.');
      const [sequence] = await manager.query(`SELECT nextval(pg_get_serial_sequence('public.fardos','id')) AS id`);
      const id = Number(sequence.id);
      const bundles = manager.getRepository(Fardo);
      const saved = await bundles.save(bundles.create({
        id, codigo: dto.codigo?.toUpperCase() ?? this.codigo(id), categoria, deposito,
        costo: dto.costo.toFixed(2), fechaCompra: dto.fechaCompra, estado: EstadoFardo.DISPONIBLE, activo: true,
      }));
      await manager.getRepository(Movimiento).save(manager.getRepository(Movimiento).create({
        fardo: saved, usuario, deposito, tipo: TipoMovimiento.ENTRADA, origen: 'Proveedor', destino: deposito.nombre,
      }));
      return this.serializarFardo({ ...saved, categoria, deposito });
    });
  }

  async crearCompra(dto: CompraDto, actor: UserContext) {
    await this.validarFechaNoFutura(dto.fecha);
    return this.dataSource.transaction(async (manager) => {
      const categories = manager.getRepository(Categoria);
      const depots = manager.getRepository(Deposito);
      const purchases = manager.getRepository(Compra);
      const bundles = manager.getRepository(Fardo);
      const movements = manager.getRepository(Movimiento);
      const users = manager.getRepository(Usuario);
      const [categoria, deposito, usuario] = await Promise.all([
        categories.findOneBy({ id: dto.categoriaId, activo: true }),
        depots.findOneBy({ id: dto.depositoId, activo: true }),
        users.findOneBy({ id: actor.id, activo: true }),
      ]);
      if (!categoria || !deposito || !usuario) throw new BadRequestException('Revisa la categoría, el depósito y el usuario.');
      const compra = await purchases.save(purchases.create({
        fecha: dto.fecha, cantidad: dto.cantidad, costoUnitario: dto.costoUnitario.toFixed(2), categoria, deposito, registradoPor: usuario,
      }));

      const ids = await manager.query(
        `SELECT nextval(pg_get_serial_sequence('public.fardos','id')) AS id FROM generate_series(1, $1)`,
        [dto.cantidad],
      ) as Array<{ id: string | number }>;
      const fardos = ids.map(({ id: rawId }) => {
        const id = Number(rawId);
        return bundles.create({
          id, codigo: this.codigo(id), categoria, deposito, compra,
          costo: dto.costoUnitario.toFixed(2), fechaCompra: dto.fecha,
          estado: EstadoFardo.DISPONIBLE, activo: true,
        });
      });
      const savedBundles = await bundles.save(fardos);
      await movements.save(savedBundles.map((fardo) => movements.create({
        fardo, usuario, deposito, tipo: TipoMovimiento.ENTRADA,
        origen: 'Proveedor', destino: deposito.nombre,
      })));
      return {
        compra: this.serializarCompra(await purchases.findOneOrFail({
          where: { id: compra.id }, relations: { categoria: true, deposito: true, registradoPor: true },
        })),
        fardos: savedBundles.map((fardo) => this.serializarFardo({ ...fardo, categoria, deposito, compra, vendidoPor: null })),
      };
    });
  }

  async vender(dto: VentaDto, actor: UserContext) {
    await this.validarFechaNoFutura(dto.fecha);
    return this.dataSource.transaction(async (manager) => {
      const bundles = manager.getRepository(Fardo);
      const fardo = await bundles.createQueryBuilder('fardo')
        .leftJoinAndSelect('fardo.categoria', 'categoria')
        .leftJoinAndSelect('fardo.deposito', 'deposito')
        .where('fardo.id = :id', { id: dto.fardoId })
        .setLock('pessimistic_write', undefined, ['fardo']).getOne();
      if (!fardo || !fardo.activo) throw new NotFoundException('No se encontró el fardo activo.');
      if (fardo.estado !== EstadoFardo.DISPONIBLE) throw new BadRequestException('Este fardo ya fue vendido.');
      if (dto.fecha < fardo.fechaCompra) throw new BadRequestException('La fecha de venta no puede ser anterior a la compra.');
      const usuario = await manager.getRepository(Usuario).findOneBy({ id: actor.id, activo: true });
      if (!usuario) throw new NotFoundException('No se encontró el usuario de la sesión.');
      fardo.estado = EstadoFardo.VENDIDO;
      fardo.precioVenta = dto.precio.toFixed(2);
      fardo.fechaVenta = dto.fecha;
      fardo.vendidoPor = usuario;
      await bundles.save(fardo);
      await manager.getRepository(Movimiento).save(manager.getRepository(Movimiento).create({
        fardo, usuario, deposito: fardo.deposito, tipo: TipoMovimiento.SALIDA,
        origen: fardo.deposito.nombre, destino: 'Venta',
      }));
      return this.serializarFardo(fardo);
    });
  }

  async transferir(dto: TransferenciaDto, actor: UserContext) {
    return this.dataSource.transaction(async (manager) => {
      const bundles = manager.getRepository(Fardo);
      const fardo = await bundles.createQueryBuilder('fardo').leftJoinAndSelect('fardo.categoria', 'categoria')
        .leftJoinAndSelect('fardo.deposito', 'origen')
        .where('fardo.id = :id AND fardo.activo = true', { id: dto.fardoId })
        .setLock('pessimistic_write', undefined, ['fardo']).getOne();
      if (!fardo) throw new NotFoundException('No se encontró el fardo activo.');
      if (fardo.estado !== EstadoFardo.DISPONIBLE) throw new BadRequestException('Solo se pueden transferir fardos disponibles.');
      const destino = await manager.getRepository(Deposito).findOneBy({ id: dto.depositoDestinoId, activo: true });
      if (!destino) throw new BadRequestException('El depósito de destino no existe o está desactivado.');
      if (destino.id === fardo.deposito.id) throw new BadRequestException('El fardo ya está en ese depósito.');
      const usuario = await manager.getRepository(Usuario).findOneBy({ id: actor.id, activo: true });
      if (!usuario) throw new NotFoundException('No se encontró el usuario de la sesión.');
      const origen = fardo.deposito;
      fardo.deposito = destino;
      await bundles.save(fardo);
      await manager.getRepository(Movimiento).save(manager.getRepository(Movimiento).create({
        fardo, usuario, deposito: destino, tipo: TipoMovimiento.TRANSFERENCIA, origen: origen.nombre, destino: destino.nombre,
      }));
      return this.serializarFardo({ ...fardo, categoria: fardo.categoria, deposito: destino });
    });
  }

  async obtenerFardo(id: number) {
    const fardo = await this.bundles.findOne({ where: { id }, relations: { categoria: true, deposito: true, compra: true, vendidoPor: true } });
    if (!fardo) throw new NotFoundException('No se encontró el fardo.');
    return fardo;
  }

  serializarFardo(f: Partial<Fardo>) {
    return {
      id: f.id, codigo: f.codigo, categoriaId: f.categoria?.id, depositoId: f.deposito?.id,
      costo: Number(f.costo), fechaCompra: f.fechaCompra, compraId: f.compra?.id,
      estado: f.estado, precioVenta: f.precioVenta === null || f.precioVenta === undefined ? undefined : Number(f.precioVenta),
      fechaVenta: f.fechaVenta ?? undefined, vendidoPor: f.vendidoPor?.usuario, activo: f.activo,
    };
  }

  serializarCompra(c: Compra) {
    return { id: c.id, fecha: c.fecha, categoriaId: c.categoria.id, depositoId: c.deposito.id, cantidad: c.cantidad,
      costoUnitario: Number(c.costoUnitario), registradoPor: c.registradoPor.usuario };
  }

  async listarCompras() {
    const rows = await this.purchases.find({ relations: { categoria: true, deposito: true, registradoPor: true }, order: { fecha: 'DESC', id: 'DESC' } });
    return rows.map((row) => this.serializarCompra(row));
  }

  async listarFardos(incluirInactivos = false) {
    const rows = await this.bundles.find({
      where: incluirInactivos ? {} : { activo: true },
      relations: { categoria: true, deposito: true, compra: true, vendidoPor: true },
      order: { id: 'ASC' },
    });
    return rows.map((row) => this.serializarFardo(row));
  }

  async editarFardo(id: number, dto: EditarFardoDto) {
    const fardo = await this.obtenerFardo(id);
    if (dto.categoriaId !== undefined) {
      const categoria = await this.categories.findOneBy({ id: dto.categoriaId, activo: true });
      if (!categoria) throw new BadRequestException('La categoría no existe o está desactivada.');
      fardo.categoria = categoria;
    }
    if (dto.costo !== undefined) fardo.costo = dto.costo.toFixed(2);
    if (dto.fechaCompra !== undefined) { await this.validarFechaNoFutura(dto.fechaCompra); fardo.fechaCompra = dto.fechaCompra; }
    return this.serializarFardo(await this.bundles.save(fardo));
  }

  async setFardoActivo(id: number, activo: boolean) {
    const fardo = await this.obtenerFardo(id);
    fardo.activo = activo;
    return this.serializarFardo(await this.bundles.save(fardo));
  }

  async listarMovimientos() {
    const rows = await this.movements.find({
      relations: { fardo: true, usuario: true }, order: { fecha: 'DESC', id: 'DESC' },
    });
    return rows.map((m) => ({ id: m.id, fecha: m.fecha.toISOString(), tipo: m.tipo,
      fardoCodigo: m.fardo.codigo, origen: m.origen, destino: m.destino, usuario: m.usuario.usuario }));
  }

  async listarVentas(desde?: string, hasta?: string) {
    if (desde && hasta && desde > hasta) throw new BadRequestException('La fecha inicial no puede ser posterior a la fecha final.');
    const query = this.bundles.createQueryBuilder('fardo')
      .leftJoinAndSelect('fardo.categoria', 'categoria')
      .leftJoinAndSelect('fardo.deposito', 'deposito')
      .leftJoinAndSelect('fardo.vendidoPor', 'vendedor')
      .where('fardo.estado = :estado AND fardo.fechaVenta IS NOT NULL', { estado: EstadoFardo.VENDIDO });
    if (desde) query.andWhere('fardo.fechaVenta >= :desde', { desde });
    if (hasta) query.andWhere('fardo.fechaVenta <= :hasta', { hasta });
    const rows = await query.orderBy('fardo.fechaVenta', 'DESC').addOrderBy('fardo.id', 'DESC').getMany();
    return rows.map((row) => this.serializarFardo(row));
  }

  async resumen() {
    const [disponibles, vendidos, ventas] = await Promise.all([
      this.bundles.countBy({ activo: true, estado: EstadoFardo.DISPONIBLE }),
      this.bundles.countBy({ activo: true, estado: EstadoFardo.VENDIDO }),
      this.bundles.createQueryBuilder('fardo').select('COALESCE(SUM(fardo.precioVenta), 0)', 'ingresos')
        .addSelect('COALESCE(SUM(fardo.costo), 0)', 'costos')
        .where('fardo.estado = :estado', { estado: EstadoFardo.VENDIDO }).getRawOne(),
    ]);
    const ingresos = Number(ventas.ingresos);
    const costos = Number(ventas.costos);
    return { disponibles, vendidos, ingresos, costos, ganancia: ingresos - costos, margen: ingresos > 0 ? (ingresos - costos) / ingresos * 100 : 0 };
  }

  async ventasMensuales(meses = 6) {
    const count = Number.isFinite(meses) ? Math.max(1, Math.min(24, Math.trunc(meses))) : 6;
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCMonth(start.getUTCMonth() - (count - 1));
    const aggregates = await this.bundles.createQueryBuilder('fardo')
      .select("to_char(date_trunc('month', fardo.fechaVenta), 'YYYY-MM')", 'mes')
      .addSelect('COUNT(*)', 'cantidad')
      .addSelect('COALESCE(SUM(fardo.precioVenta), 0)', 'ingresos')
      .addSelect('COALESCE(SUM(fardo.precioVenta - fardo.costo), 0)', 'ganancia')
      .where('fardo.estado = :estado AND fardo.fechaVenta >= :desde', { estado: EstadoFardo.VENDIDO, desde: start.toISOString().slice(0, 10) })
      .groupBy("date_trunc('month', fardo.fechaVenta)")
      .orderBy("date_trunc('month', fardo.fechaVenta)", 'ASC').getRawMany();
    const indexed = new Map(aggregates.map((row) => [row.mes, row]));
    const months: Array<{ mes: string; cantidad: number; ingresos: number; ganancia: number }> = [];
    const cursor = new Date(start);
    for (let index = 0; index < count; index++) {
      const key = cursor.toISOString().slice(0, 7);
      const row = indexed.get(key);
      months.push({ mes: key, cantidad: Number(row?.cantidad ?? 0), ingresos: Number(row?.ingresos ?? 0), ganancia: Number(row?.ganancia ?? 0) });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return months;
  }
}
