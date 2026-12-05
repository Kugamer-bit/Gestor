import { randomBytes, randomUUID } from "node:crypto";
import { SERVICES } from "../catalog";
import type { Order, PaymentEvent, ServicePrice } from "../types";
import type { Store } from "./types";

/**
 * Almacenamiento en memoria para desarrollo y demo. Se pierde al reiniciar.
 * Node ejecuta cada transición de forma síncrona, así que claimOrder es atómico.
 */
export function createMemoryStore(): Store {
  const now = () => new Date().toISOString();
  const prices = new Map<string, ServicePrice>(
    SERVICES.map((s) => [s.id, { id: s.id, precio: s.precioDefault, costo: s.costoDefault, activo: true, updated_at: now() }]),
  );
  const orders = new Map<string, Order>();
  const events: PaymentEvent[] = [];

  return {
    kind: "memory",
    async listPrices() {
      return [...prices.values()].map((p) => ({ ...p }));
    },
    async updatePrice(id, data) {
      const p = prices.get(id);
      if (!p) throw new Error("Servicio inexistente");
      prices.set(id, { ...p, ...data, updated_at: now() });
    },
    async createOrder(data) {
      const o: Order = {
        ...data,
        id: randomUUID(),
        access_token: randomBytes(24).toString("base64url"),
        status: "pending_payment",
        mp_preference_id: null,
        mp_payment_id: null,
        report: null,
        error: null,
        email_sent_at: null,
        created_at: now(),
        paid_at: null,
        completed_at: null,
      };
      orders.set(o.id, o);
      return { ...o };
    },
    async getOrder(id) {
      const o = orders.get(id);
      return o ? structuredClone(o) : null;
    },
    async listOrders(limit = 100) {
      return [...orders.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit).map((o) => structuredClone(o));
    },
    async setPreference(id, preferenceId) {
      const o = orders.get(id);
      if (o) o.mp_preference_id = preferenceId;
    },
    async claimOrder(id, from, patch) {
      const o = orders.get(id);
      if (!o || !from.includes(o.status)) return null;
      Object.assign(o, patch, { status: "processing" });
      return structuredClone(o);
    },
    async updateOrder(id, patch) {
      const o = orders.get(id);
      if (o) Object.assign(o, patch);
    },
    async logPaymentEvent(ev) {
      events.push(ev);
    },
    async saveReport(id, report) {
      const o = orders.get(id);
      if (o) o.report = report;
    },
  };
}
