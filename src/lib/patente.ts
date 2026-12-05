/** Formatos de dominio aceptados en Argentina. */
const FORMATS: { re: RegExp; pretty: (d: string) => string; label: string }[] = [
  { re: /^[A-Z]{2}\d{3}[A-Z]{2}$/, pretty: (d) => `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`, label: "Mercosur auto" },
  { re: /^[A-Z]{3}\d{3}$/, pretty: (d) => `${d.slice(0, 3)} ${d.slice(3)}`, label: "Auto anterior" },
  { re: /^[A-Z]\d{3}[A-Z]{3}$/, pretty: (d) => `${d[0]} ${d.slice(1, 4)} ${d.slice(4)}`, label: "Mercosur moto" },
  { re: /^\d{3}[A-Z]{3}$/, pretty: (d) => `${d.slice(0, 3)} ${d.slice(3)}`, label: "Moto anterior" },
];

export function normalizarDominio(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function esDominioValido(input: string): boolean {
  const d = normalizarDominio(input);
  return FORMATS.some((f) => f.re.test(d));
}

export function formatearDominio(input: string): string {
  const d = normalizarDominio(input);
  const f = FORMATS.find((x) => x.re.test(d));
  return f ? f.pretty(d) : d;
}
