import type { ConsultaTipo } from "./catalog";

export type OrderStatus =
  | "pending_payment" // creada, esperando el pago
  | "payment_rejected" // MP informó rechazo; el cliente puede reintentar
  | "processing" // pago acreditado y reclamado; consultando proveedor
  | "completed" // informe generado
  | "failed"; // falló la consulta o el PDF; se reintenta desde el admin

export interface ServicePrice {
  id: string;
  precio: number;
  costo: number;
  activo: boolean;
  updated_at: string;
}

export interface Multa {
  jurisdiccion: string;
  fecha: string; // YYYY-MM-DD
  detalle: string;
  importe: number;
  estado: string;
}

export interface CuotaPatente {
  periodo: string;
  vencimiento: string;
  importe: number;
}

export interface ResultadoMultas {
  tipo: "multas";
  fuente: string;
  jurisdiccionesConsultadas: string[];
  multas: Multa[];
}

export interface ResultadoPatentes {
  tipo: "patentes";
  fuente: string;
  administracion: "provincial" | "municipal";
  organismo: string;
  cuotas: CuotaPatente[];
}

export type ResultadoConsulta = ResultadoMultas | ResultadoPatentes;

export interface ReportData {
  generadoEn: string;
  esSimulado: boolean;
  resultados: ResultadoConsulta[];
  incluyeGuiaVenta: boolean;
}

export interface Order {
  id: string;
  access_token: string;
  dominio: string;
  service_id: string;
  email: string;
  nombre: string | null;
  provincia: string | null;
  precio: number;
  costo: number;
  status: OrderStatus;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  report: ReportData | null;
  error: string | null;
  email_sent_at: string | null;
  created_at: string;
  paid_at: string | null;
  completed_at: string | null;
}

export interface NewOrder {
  dominio: string;
  service_id: string;
  email: string;
  nombre: string | null;
  provincia: string | null;
  precio: number;
  costo: number;
}

export interface PaymentEvent {
  mp_payment_id: string;
  order_id: string | null;
  status: string;
  amount: number | null;
  raw: unknown;
}

export type { ConsultaTipo };
