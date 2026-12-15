import type { Categoria, Deposito, Fardo, Movimiento, TipoMovimiento } from "../types";

export function siguienteId(lista: { id: number }[]): number {
  let mayor = 0;
  for (const item of lista) {
    if (item.id > mayor) mayor = item.id;
  }
  return mayor + 1;
}

export function nombreCategoria(categorias: Categoria[], id: number): string {
  const categoria = categorias.find((c) => c.id === id);
  return categoria ? categoria.nombre : "—";
}

export function nombreDeposito(depositos: Deposito[], id: number): string {
  const deposito = depositos.find((d) => d.id === id);
  return deposito ? deposito.nombre : "—";
}

/** Busca el número más alto entre los códigos FAR-001, FAR-002... y devuelve el siguiente. */
export function siguienteNumeroCodigo(fardos: Fardo[]): number {
  let mayor = 0;
  for (const f of fardos) {
    const partes = /^FAR-(\d+)$/.exec(f.codigo);
    if (partes && Number(partes[1]) > mayor) mayor = Number(partes[1]);
  }
  return mayor + 1;
}

export function formatearCodigo(numero: number): string {
  return "FAR-" + String(numero).padStart(3, "0");
}

/** buscarFardo(): filtra por código, categoría o depósito. */
export function buscarFardo(lista: Fardo[], texto: string, categorias: Categoria[], depositos: Deposito[]): Fardo[] {
  const t = texto.trim().toLowerCase();
  if (t === "") return lista;
  return lista.filter(
    (f) =>
      f.codigo.toLowerCase().includes(t) ||
      nombreCategoria(categorias, f.categoriaId).toLowerCase().includes(t) ||
      nombreDeposito(depositos, f.depositoId).toLowerCase().includes(t)
  );
}

/** Ventas = fardos con estado "vendido" cuya fecha de venta cae dentro del rango (vacío = sin límite). */
export function filtrarVentasPorRango(fardos: Fardo[], desde: string, hasta: string): Fardo[] {
  return fardos.filter(
    (f) =>
      f.estado === "vendido" &&
      f.fechaVenta !== undefined &&
      (desde === "" || f.fechaVenta >= desde) &&
      (hasta === "" || f.fechaVenta <= hasta)
  );
}

export function calcularTotalVentas(vendidos: Fardo[]): number {
  let total = 0;
  for (const f of vendidos) total += f.precioVenta ?? 0;
  return total;
}

export function calcularTotalCostos(fardos: Fardo[]): number {
  let total = 0;
  for (const f of fardos) total += f.costo;
  return total;
}

/** Ganancia bruta de un fardo = precio de venta - costo de adquisición. */
export function gananciaDe(f: Fardo): number {
  return (f.precioVenta ?? 0) - f.costo;
}

export function calcularGananciaBruta(vendidos: Fardo[]): number {
  return calcularTotalVentas(vendidos) - calcularTotalCostos(vendidos);
}

export function crearMovimiento(
  id: number, tipo: TipoMovimiento, fardoCodigo: string, origen: string, destino: string, usuario: string
): Movimiento {
  return { id, fecha: new Date().toISOString(), tipo, fardoCodigo, origen, destino, usuario };
}
