import type { NewOrder, Order, OrderStatus, PaymentEvent, ReportData, ServicePrice } from "../types";

export interface Store {
  readonly kind: "memory" | "supabase";
  listPrices(): Promise<ServicePrice[]>;
  updatePrice(id: string, data: { precio: number; costo: number; activo: boolean }): Promise<void>;

  createOrder(data: NewOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | null>;
  listOrders(limit?: number): Promise<Order[]>;
  setPreference(id: string, preferenceId: string): Promise<void>;

  /**
   * Transición atómica: pasa el pedido a `processing` sólo si está en uno de
   * los estados `from`. Devuelve el pedido si esta llamada lo reclamó, o null
   * si otro proceso ya lo tomó. Es la base de la idempotencia del webhook.
   */
  claimOrder(id: string, from: OrderStatus[], patch: Partial<Order>): Promise<Order | null>;
  updateOrder(id: string, patch: Partial<Order>): Promise<void>;

  /** Registra cada notificación de pago recibida (auditoría). */
  logPaymentEvent(ev: PaymentEvent): Promise<void>;
  saveReport(id: string, report: ReportData): Promise<void>;
}
