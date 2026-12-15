import type { Pagina, Rol } from "../types";
import type { NombreIcono } from "../components/Icono";

export interface ItemMenu {
  id: Pagina;
  etiqueta: string;
  icono: NombreIcono;
  grupo: string;
  roles: Rol[]; // quién puede ver esta página (permisos por rol)
}

const TODOS: Rol[] = ["administrador", "empleado"];
const SOLO_ADMIN: Rol[] = ["administrador"];

export const MENU: ItemMenu[] = [
  { id: "dashboard", etiqueta: "Panel", icono: "panel", grupo: "Operación", roles: TODOS },
  { id: "fardos", etiqueta: "Fardos", icono: "paquete", grupo: "Operación", roles: TODOS },
  { id: "ventas", etiqueta: "Ventas", icono: "venta", grupo: "Operación", roles: TODOS },
  { id: "compras", etiqueta: "Compras", icono: "carrito", grupo: "Operación", roles: SOLO_ADMIN },
  { id: "movimientos", etiqueta: "Movimientos", icono: "transferir", grupo: "Operación", roles: TODOS },
  { id: "estadisticas", etiqueta: "Estadísticas", icono: "grafico", grupo: "Análisis", roles: TODOS },
  { id: "reportes", etiqueta: "Reportes", icono: "documento", grupo: "Análisis", roles: SOLO_ADMIN },
  { id: "categorias", etiqueta: "Categorías", icono: "etiqueta", grupo: "Administración", roles: SOLO_ADMIN },
  { id: "depositos", etiqueta: "Depósitos", icono: "deposito", grupo: "Administración", roles: SOLO_ADMIN },
  { id: "usuarios", etiqueta: "Usuarios", icono: "usuarios", grupo: "Administración", roles: SOLO_ADMIN },
  { id: "accesos", etiqueta: "Registro de accesos", icono: "reloj", grupo: "Administración", roles: SOLO_ADMIN },
];

export function puedeVer(pagina: Pagina, rol: Rol): boolean {
  const item = MENU.find((m) => m.id === pagina);
  return item !== undefined && item.roles.includes(rol);
}

