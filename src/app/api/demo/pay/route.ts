import { after, NextResponse } from "next/server";
import { getOrderWithToken } from "@/lib/access";
import { config } from "@/lib/config";
import { applyPayment, fulfillOrder } from "@/lib/fulfillment";

/**
 * Sólo en modo demo (sin MP_ACCESS_TOKEN): simula la notificación de Mercado Pago
 * y pasa por el mismo applyPayment que el webhook real.
 */
export async function POST(req: Request) {
  if (config.paymentsMode !== "demo") return NextResponse.json({ error: "no disponible" }, { status: 404 });
  const { orderId, token, approve } = (await req.json().catch(() => ({}))) as { orderId?: string; token?: string; approve?: boolean };
  const order = await getOrderWithToken(orderId ?? "", token);
  if (!order) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });

  const outcome = await applyPayment({
    id: "DEMO-" + Date.now(),
    status: approve ? "approved" : "rejected",
    amount: order.precio,
    currency: "ARS",
    externalReference: order.id,
    raw: { demo: true },
  });
  if (outcome.result === "claimed") {
    const o = outcome.order;
    after(async () => {
      await new Promise((r) => setTimeout(r, 1500)); // para que se vea el estado "procesando"
      await fulfillOrder(o);
    });
  }
  return NextResponse.json({ result: outcome.result, redirectUrl: `/pedido/${order.id}?t=${order.access_token}` });
}
