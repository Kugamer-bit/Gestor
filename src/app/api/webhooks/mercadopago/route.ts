import { after, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { applyPayment, fulfillOrder } from "@/lib/fulfillment";
import { getPayment } from "@/lib/payments/mercadopago";
import { verifyMpSignature } from "@/lib/payments/signature";

/**
 * Notificaciones de Mercado Pago. Flujo:
 * 1. Valida la firma x-signature (si MP_WEBHOOK_SECRET está configurado).
 * 2. Consulta el pago a la API de MP (fuente de verdad).
 * 3. applyPayment reclama el pedido de forma atómica (idempotente).
 * 4. Responde 200 enseguida y ejecuta la consulta después (after()).
 */
export async function POST(req: Request) {
  if (config.paymentsMode !== "mercadopago") return NextResponse.json({ ok: false }, { status: 404 });

  const url = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { type?: string; action?: string; data?: { id?: string | number } };
  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const dataId = url.searchParams.get("data.id") ?? (body.data?.id != null ? String(body.data.id) : null) ?? url.searchParams.get("id");

  if (config.mpWebhookSecret) {
    const ok = verifyMpSignature({
      xSignature: req.headers.get("x-signature"),
      xRequestId: req.headers.get("x-request-id"),
      dataId,
      secret: config.mpWebhookSecret,
    });
    if (!ok) return NextResponse.json({ error: "firma inválida" }, { status: 401 });
  } else {
    console.warn("[webhook] MP_WEBHOOK_SECRET no configurado: no se valida la firma (el pago igual se verifica contra la API).");
  }

  if (type !== "payment" || !dataId || !/^\d+$/.test(dataId)) return NextResponse.json({ ok: true, ignored: true });

  let outcome;
  try {
    const payment = await getPayment(dataId);
    outcome = await applyPayment(payment);
  } catch (e) {
    console.error("[webhook] error procesando pago", dataId, e);
    // 500 para que Mercado Pago reintente.
    return NextResponse.json({ error: "error temporal" }, { status: 500 });
  }

  if (outcome.result === "claimed") {
    const order = outcome.order;
    after(() => fulfillOrder(order));
  }
  return NextResponse.json({ ok: true, result: outcome.result });
}
