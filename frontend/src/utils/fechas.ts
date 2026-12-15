const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export function aISO(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

export function hoyISO(): string {
  return aISO(new Date());
}

export function haceDias(n: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - n);
  return aISO(fecha);
}

export function primerDiaDelMes(): string {
  const fecha = new Date();
  fecha.setDate(1);
  return aISO(fecha);
}

/** "2026-11-05" -> "05/11/2026" */
export function formatoFecha(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
}

export function formatoFechaHora(iso: string): string {
  return new Date(iso).toLocaleString("es-BO");
}

/** Devuelve las claves "AAAA-MM" de los últimos N meses (el último es el mes actual). */
export function ultimosMeses(cantidad: number): string[] {
  const lista: string[] = [];
  const hoy = new Date();
  for (let i = cantidad - 1; i >= 0; i--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    lista.push(aISO(fecha).slice(0, 7));
  }
  return lista;
}

/** "2026-11" -> "Nov 26" */
export function etiquetaMes(clave: string): string {
  const [anio, mes] = clave.split("-");
  return `${MESES[Number(mes) - 1]} ${anio.slice(2)}`;
}
