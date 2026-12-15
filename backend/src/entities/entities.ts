import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';

export enum Rol { ADMINISTRADOR = 'administrador', EMPLEADO = 'empleado' }
export enum EstadoFardo { DISPONIBLE = 'disponible', VENDIDO = 'vendido' }
export enum TipoMovimiento { ENTRADA = 'entrada', SALIDA = 'salida', TRANSFERENCIA = 'transferencia' }
export enum EventoAcceso { INGRESO = 'ingreso', SALIDA = 'salida', INTENTO_FALLIDO = 'intento fallido' }

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 120 }) nombre: string;
  @Index({ unique: true }) @Column({ length: 20 }) usuario: string;
  @Index({ unique: true }) @Column({ length: 254 }) correo: string;
  @Column({ name: 'password_hash', length: 255, select: false }) passwordHash: string;
  @Column({ type: 'enum', enum: Rol, default: Rol.EMPLEADO }) rol: Rol;
  @Column({ default: true }) activo: boolean;
  @Column({ name: 'intentos_fallidos', default: 0 }) intentosFallidos: number;
  @Column({ name: 'bloqueado_hasta', type: 'timestamptz', nullable: true }) bloqueadoHasta: Date | null;
  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' }) creadoEn: Date;
  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' }) actualizadoEn: Date;
  @OneToMany(() => Acceso, (acceso) => acceso.usuario) accesos: Acceso[];
  @OneToMany(() => RestablecimientoContrasena, (token) => token.usuario) restablecimientos: RestablecimientoContrasena[];
  @OneToMany(() => Compra, (compra) => compra.registradoPor) compras: Compra[];
  @OneToMany(() => Fardo, (fardo) => fardo.vendidoPor) ventas: Fardo[];
  @OneToMany(() => Movimiento, (movimiento) => movimiento.usuario) movimientos: Movimiento[];
}

@Entity('categorias')
export class Categoria {
  @PrimaryGeneratedColumn() id: number;
  @Index({ unique: true }) @Column({ length: 80 }) nombre: string;
  @Column({ length: 300, default: '' }) descripcion: string;
  @Column({ default: true }) activo: boolean;
  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' }) creadoEn: Date;
  @OneToMany(() => Fardo, (fardo) => fardo.categoria) fardos: Fardo[];
  @OneToMany(() => Compra, (compra) => compra.categoria) compras: Compra[];
}

@Entity('depositos')
export class Deposito {
  @PrimaryGeneratedColumn() id: number;
  @Index({ unique: true }) @Column({ length: 100 }) nombre: string;
  @Column({ length: 250, default: '' }) direccion: string;
  @Column({ default: true }) activo: boolean;
  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' }) creadoEn: Date;
  @OneToMany(() => Fardo, (fardo) => fardo.deposito) fardos: Fardo[];
  @OneToMany(() => Compra, (compra) => compra.deposito) compras: Compra[];
  @OneToMany(() => Movimiento, (movimiento) => movimiento.deposito) movimientos: Movimiento[];
}

@Entity('compras')
export class Compra {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'date' }) fecha: string;
  @Column() cantidad: number;
  @Column({ name: 'costo_unitario', type: 'numeric', precision: 12, scale: 2 }) costoUnitario: string;
  @ManyToOne(() => Categoria, (categoria) => categoria.compras, { nullable: false }) @JoinColumn({ name: 'categoria_id' }) categoria: Categoria;
  @ManyToOne(() => Deposito, (deposito) => deposito.compras, { nullable: false }) @JoinColumn({ name: 'deposito_id' }) deposito: Deposito;
  @ManyToOne(() => Usuario, (usuario) => usuario.compras, { nullable: false }) @JoinColumn({ name: 'registrado_por_id' }) registradoPor: Usuario;
  @OneToMany(() => Fardo, (fardo) => fardo.compra) fardos: Fardo[];
  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' }) creadoEn: Date;
}

@Entity('fardos')
@Index('idx_fardos_activo_estado_deposito', ['activo', 'estado', 'deposito'])
export class Fardo {
  @PrimaryGeneratedColumn() id: number;
  @Index({ unique: true }) @Column({ length: 32 }) codigo: string;
  @Column({ type: 'numeric', precision: 12, scale: 2 }) costo: string;
  @Column({ name: 'fecha_compra', type: 'date' }) fechaCompra: string;
  @Column({ type: 'enum', enum: EstadoFardo, default: EstadoFardo.DISPONIBLE }) estado: EstadoFardo;
  @Column({ name: 'precio_venta', type: 'numeric', precision: 12, scale: 2, nullable: true }) precioVenta: string | null;
  @Column({ name: 'fecha_venta', type: 'date', nullable: true }) fechaVenta: string | null;
  @Column({ default: true }) activo: boolean;
  @ManyToOne(() => Categoria, (categoria) => categoria.fardos, { nullable: false }) @JoinColumn({ name: 'categoria_id' }) categoria: Categoria;
  @ManyToOne(() => Deposito, (deposito) => deposito.fardos, { nullable: false }) @JoinColumn({ name: 'deposito_id' }) deposito: Deposito;
  @ManyToOne(() => Compra, (compra) => compra.fardos, { nullable: true }) @JoinColumn({ name: 'compra_id' }) compra: Compra | null;
  @ManyToOne(() => Usuario, (usuario) => usuario.ventas, { nullable: true }) @JoinColumn({ name: 'vendido_por_id' }) vendidoPor: Usuario | null;
  @OneToMany(() => Movimiento, (movimiento) => movimiento.fardo) movimientos: Movimiento[];
  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' }) creadoEn: Date;
}

@Entity('movimientos')
@Index('idx_movimientos_fecha', ['fecha'])
export class Movimiento {
  @PrimaryGeneratedColumn() id: number;
  @CreateDateColumn({ type: 'timestamptz' }) fecha: Date;
  @Column({ type: 'enum', enum: TipoMovimiento }) tipo: TipoMovimiento;
  @Column({ length: 120 }) origen: string;
  @Column({ length: 120 }) destino: string;
  @ManyToOne(() => Fardo, (fardo) => fardo.movimientos, { nullable: false }) @JoinColumn({ name: 'fardo_id' }) fardo: Fardo;
  @ManyToOne(() => Usuario, (usuario) => usuario.movimientos, { nullable: false }) @JoinColumn({ name: 'usuario_id' }) usuario: Usuario;
  @ManyToOne(() => Deposito, (deposito) => deposito.movimientos, { nullable: true }) @JoinColumn({ name: 'deposito_id' }) deposito: Deposito | null;
}

@Entity('accesos')
@Index('idx_accesos_usuario_fecha', ['usuario', 'fecha'])
export class Acceso {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Usuario, (usuario) => usuario.accesos, { nullable: true }) @JoinColumn({ name: 'usuario_id' }) usuario: Usuario | null;
  @Column({ name: 'nombre_usuario', length: 120 }) nombreUsuario: string;
  @Column({ type: 'enum', enum: EventoAcceso }) evento: EventoAcceso;
  @Column({ length: 64 }) ip: string;
  @Column({ length: 300 }) navegador: string;
  @CreateDateColumn({ type: 'timestamptz' }) fecha: Date;
}

@Entity('restablecimientos_contrasena')
export class RestablecimientoContrasena {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Usuario, (usuario) => usuario.restablecimientos, { nullable: false, onDelete: 'CASCADE' }) @JoinColumn({ name: 'usuario_id' }) usuario: Usuario;
  @Index({ unique: true }) @Column({ name: 'token_hash', length: 128 }) tokenHash: string;
  @Column({ name: 'expira_en', type: 'timestamptz' }) expiraEn: Date;
  @Column({ name: 'usado_en', type: 'timestamptz', nullable: true }) usadoEn: Date | null;
}

export const ENTITIES = [Usuario, Categoria, Deposito, Compra, Fardo, Movimiento, Acceso, RestablecimientoContrasena];

