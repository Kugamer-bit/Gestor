import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import { config } from "../config";
import type { Order } from "../types";

export interface PaymentInfo {
  id: string;
  status: string; // approved | pending | in_process | rejected | cancelled | refunded ...
  amount: number;
  currency: string;
  externalReference: string | null;
  raw: unknown;
}

function client() {
  return new MercadoPagoConfig({ accessToken: config.mpAccessToken, options: { timeout: 10000 } });
}

/** Crea la preferencia de Checkout Pro y devuelve la URL a la que se redirige al cliente. */
export async function createCheckout(order: Order, titulo: string): Promise<{ preferenceId: string; url: string }> {
  const base = config.baseUrl;
  const back = `${base}/pedido/${order.id}?t=${order.access_token}`;
  const pref = await new Preference(client()).create({
    body: {
      items: [{ id: order.service_id, title: `${titulo} - ${order.dominio}`, quantity: 1, unit_price: order.precio, currency_id: "ARS" }],
      payer: { email: order.email },
      external_reference: order.id,
      notification_url: `${base}/api/webhooks/mercadopago`,
      back_urls: { success: back, pending: back, failure: back },
      auto_return: "approved",
      statement_descriptor: "GESTORIA AUTOMOTOR",
    },
    requestOptions: { idempotencyKey: `pref-${order.id}` },
  });
  // Con credenciales de prueba se usa sandbox_init_point.
  const sandbox = config.mpAccessToken.startsWith("TEST-");
  const url = (sandbox ? pref.sandbox_init_point : pref.init_point) ?? pref.init_point;
  if (!pref.id || !url) throw new Error("Mercado Pago no devolvió la preferencia");
  return { preferenceId: pref.id, url };
}

/** Consulta el pago directamente a la API: nunca se confía en los datos del webhook ni del redirect. */
export async function getPayment(id: string): Promise<PaymentInfo> {
  const p = await new Payment(client()).get({ id });
  return {
    id: String(p.id),
    status: p.status ?? "unknown",
    amount: Number(p.transaction_amount ?? 0),
    currency: p.currency_id ?? "",
    externalReference: p.external_reference ?? null,
    raw: { id: p.id, status: p.status, status_detail: p.status_detail, transaction_amount: p.transaction_amount, date_approved: p.date_approved },
  };
}
