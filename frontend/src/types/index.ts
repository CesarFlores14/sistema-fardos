import type { Dispatch, SetStateAction } from "react";

export type Rol = "administrador" | "empleado";
export type EstadoFardo = "disponible" | "vendido";
export type TipoMovimiento = "entrada" | "salida" | "transferencia";
export type EventoAcceso = "ingreso" | "salida" | "intento fallido";
export type Pagina =
  | "dashboard" | "fardos" | "ventas" | "compras" | "movimientos"
  | "estadisticas" | "reportes"
  | "categorias" | "depositos" | "usuarios" | "accesos";

export interface Usuario {
  id: number;
  nombre: string;
  usuario: string;
  correo: string;
  contrasena?: string;
  rol: Rol;
  activo: boolean;
}

export interface Categoria { id: number; nombre: string; descripcion: string; activo: boolean }
export interface Deposito { id: number; nombre: string; direccion: string; activo: boolean }

export interface Fardo {
  id: number;
  codigo: string;
  categoriaId: number;
  depositoId: number;
  costo: number;
  fechaCompra: string; // AAAA-MM-DD
  compraId?: number;
  estado: EstadoFardo;
  precioVenta?: number;
  fechaVenta?: string; // AAAA-MM-DD
  vendidoPor?: string;
  activo: boolean; // false = eliminación lógica
}

export interface Compra {
  id: number;
  fecha: string;
  categoriaId: number;
  depositoId: number;
  cantidad: number;
  costoUnitario: number;
  registradoPor: string;
}

export interface Movimiento {
  id: number;
  fecha: string; // fecha y hora ISO
  tipo: TipoMovimiento;
  fardoCodigo: string;
  origen: string;
  destino: string;
  usuario: string;
}

export interface Acceso {
  id: number;
  usuario: string;
  evento: EventoAcceso;
  ip: string;
  navegador: string;
  fecha: string;
}

type Setter<T> = Dispatch<SetStateAction<T[]>>;

/** Datos de la aplicación cargados desde la API. */
export interface Datos {
  usuarios: Usuario[]; setUsuarios: Setter<Usuario>;
  categorias: Categoria[]; setCategorias: Setter<Categoria>;
  depositos: Deposito[]; setDepositos: Setter<Deposito>;
  fardos: Fardo[]; setFardos: Setter<Fardo>;
  compras: Compra[]; setCompras: Setter<Compra>;
  movimientos: Movimiento[]; setMovimientos: Setter<Movimiento>;
  accesos: Acceso[];
  recargar: () => Promise<void>;
}

export type Avisar = (texto: string, tipo?: "ok" | "error") => void;
export type Errores = Record<string, string>;

/** Propiedades que reciben todas las páginas internas. */
export interface PropsPagina {
  datos: Datos;
  usuario: Usuario;
  avisar: Avisar;
}
