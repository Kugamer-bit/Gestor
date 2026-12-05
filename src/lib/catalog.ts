/**
 * Catálogo de servicios del MVP. Los precios viven en la base (tabla `services`)
 * y se editan desde /admin; los valores de acá son sólo la carga inicial.
 * TODOS LOS PRECIOS SON DE EJEMPLO.
 */
export type ConsultaTipo = "multas" | "patentes";

export interface ServiceDef {
  id: string;
  nombre: string;
  descripcion: string;
  items: string[];
  /** Consultas que el servicio ejecuta contra el proveedor. */
  consultas: ConsultaTipo[];
  /** Texto extra que se agrega al informe (p. ej. guía de venta). */
  incluyeGuiaVenta?: boolean;
  esPaquete?: boolean;
  /** Precio final al cliente, en pesos (ejemplo). */
  precioDefault: number;
  /** Costo estimado del proveedor por pedido, en pesos (ejemplo, sólo admin). */
  costoDefault: number;
}

export const SERVICES: ServiceDef[] = [
  {
    id: "multas",
    nombre: "Multas e infracciones",
    descripcion: "Infracciones registradas en las jurisdicciones cubiertas por el proveedor.",
    items: ["Infracciones por jurisdicción", "Fecha e importe informado", "Informe PDF"],
    consultas: ["multas"],
    precioDefault: 20000,
    costoDefault: 3500,
  },
  {
    id: "patentes",
    nombre: "Deuda de patentes",
    descripcion: "Detecta si el impuesto es provincial o municipal y trae los períodos adeudados.",
    items: ["Jurisdicción tributaria (provincia o municipio)", "Períodos adeudados", "Informe PDF"],
    consultas: ["patentes"],
    precioDefault: 18000,
    costoDefault: 3000,
  },
  {
    id: "paquete-venta",
    nombre: "Paquete para vender",
    descripcion: "Multas y patentes en un solo informe, más una guía de documentación para la venta.",
    items: ["Multas e infracciones", "Deuda de patentes", "Guía de documentación y transferencia"],
    consultas: ["multas", "patentes"],
    incluyeGuiaVenta: true,
    esPaquete: true,
    precioDefault: 32000,
    costoDefault: 6500,
  },
];

export function getServiceDef(id: string): ServiceDef | undefined {
  return SERVICES.find((s) => s.id === id);
}

/** Comisión estimada de Mercado Pago para el cálculo de margen en el admin (ejemplo). */
export const MP_FEE_ESTIMADA = Number(process.env.MP_FEE_PERCENT ?? "7.62") / 100; // 6,3% + IVA
