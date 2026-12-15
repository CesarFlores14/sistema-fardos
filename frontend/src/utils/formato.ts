export function formatoBs(numero: number): string {
  return "Bs " + numero.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
