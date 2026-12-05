export function formatARS(n: number): string {
  return "$" + Math.round(n).toLocaleString("es-AR");
}
