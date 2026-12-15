export type Fortaleza = "débil" | "intermedia" | "fuerte";

/** Evalúa la contraseña con los criterios que también aplica el backend. */
export function evaluarFortaleza(clave: string): { nivel: Fortaleza; puntos: number } {
  let puntos = 0;
  if (clave.length >= 12) puntos++;
  if (/[a-z]/.test(clave)) puntos++;
  if (/[A-Z]/.test(clave)) puntos++;
  if (/[0-9]/.test(clave)) puntos++;
  if (/[^A-Za-z0-9]/.test(clave)) puntos++;
  return { nivel: puntos >= 5 ? "fuerte" : puntos >= 3 ? "intermedia" : "débil", puntos };
}

export const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USUARIO_VALIDO = /^[a-zA-Z0-9_.]{4,20}$/;
