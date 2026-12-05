import { getServiceDef } from "./catalog";
import { config } from "./config";
import { sendReportEmail } from "./email";
import type { PaymentInfo } from "./payments/mercadopago";
import { getProvider } from "./providers";
import { buildReportPdf } from "./report/pdf";
import { getStore } from "./store";
import type { Order, ReportData, ResultadoConsulta } from "./types";

export type NotificationOutcome =
  | { result: "claimed"; order: Order }
  | { result: "already_processed" | "unknown_order" | "ignored" | "rejected" | "amount_mismatch"; detail?: string };

/**
 * Aplica un pago ya verificado contra la API de Mercado Pago.
 * Idempotente: el pedido sólo pasa a `processing` una vez (claimOrder atómico),
 * así que notificaciones repetidas no vuelven a ejecutar la consulta.
 */
export async function applyPayment(payment: PaymentInfo): Promise<NotificationOutcome> {
  const store = getStore();
  const orderId = payment.externalReference;
  await store.logPaymentEvent({ mp_payment_id: payment.id, order_id: isUuid(orderId) ? orderId : null, status: payment.status, amount: payment.amount, raw: payment.raw });

  if (!orderId || !isUuid(orderId)) return { result: "unknown_order" };
  const order = await store.getOrder(orderId);
  if (!order) return { result: "unknown_order" };

  if (payment.status === "approved") {
    if (payment.currency !== "ARS" || payment.amount + 0.001 < order.precio) {
      await store.updateOrder(order.id, { error: `Pago ${payment.id} por ${payment.amount} ${payment.currency} no coincide con el precio ${order.precio} ARS` });
      return { result: "amount_mismatch" };
    }
    const claimed = await store.claimOrder(order.id, ["pending_payment", "payment_rejected"], {
      mp_payment_id: payment.id,
      paid_at: new Date().toISOString(),
      error: null,
    });
    return claimed ? { result: "claimed", order: claimed } : { result: "already_processed" };
  }

  if ((payment.status === "rejected" || payment.status === "cancelled") && order.status === "pending_payment") {
    await store.updateOrder(order.id, { status: "payment_rejected" });
    return { result: "rejected" };
  }
  return { result: "ignored", detail: payment.status };
}

/** Ejecuta las consultas, guarda el informe y lo envía por mail. Llamar sólo después de reclamar el pedido. */
export async function fulfillOrder(order: Order): Promise<void> {
  const store = getStore();
  const svc = getServiceDef(order.service_id);
  try {
    if (!svc) throw new Error(`Servicio desconocido: ${order.service_id}`);
    const provider = getProvider();
    const input = { dominio: order.dominio, provincia: order.provincia };
    const resultados: ResultadoConsulta[] = [];
    for (const c of svc.consultas) {
      resultados.push(c === "multas" ? await provider.consultarMultas(input) : await provider.consultarPatentes(input));
    }
    const report: ReportData = {
      generadoEn: new Date().toISOString(),
      esSimulado: provider.esSimulado,
      resultados,
      incluyeGuiaVenta: !!svc.incluyeGuiaVenta,
    };
    await store.saveReport(order.id, report);
    await store.updateOrder(order.id, { status: "completed", completed_at: new Date().toISOString(), error: null });

    const pdf = await buildReportPdf(order, svc.nombre, report);
    try {
      const r = await sendReportEmail({ order, servicioNombre: svc.nombre, pdf, link: orderLink(order) });
      if (r.sent) await store.updateOrder(order.id, { email_sent_at: new Date().toISOString() });
    } catch (e) {
      // El informe ya está disponible en la página; el mail se puede reenviar desde el admin.
      await store.updateOrder(order.id, { error: errMsg(e) });
    }
  } catch (e) {
    console.error(`[fulfillment] pedido ${order.id}:`, e);
    await store.updateOrder(order.id, { status: "failed", error: errMsg(e) });
  }
}

/** Reintento manual desde el admin para pedidos fallidos (también idempotente). */
export async function retryOrder(id: string): Promise<boolean> {
  const claimed = await getStore().claimOrder(id, ["failed"], { error: null });
  if (!claimed) return false;
  await fulfillOrder(claimed);
  return true;
}

export function orderLink(order: Pick<Order, "id" | "access_token">) {
  return `${config.baseUrl}/pedido/${order.id}?t=${order.access_token}`;
}

function isUuid(s: string | null): s is string {
  return !!s && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}
function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}
