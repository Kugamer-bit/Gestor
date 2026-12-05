import { NextResponse } from "next/server";
import { z } from "zod";
import { getServiceDef } from "@/lib/catalog";
import { config } from "@/lib/config";
import { esDominioValido, normalizarDominio } from "@/lib/patente";
import { createCheckout } from "@/lib/payments/mercadopago";
import { getStore } from "@/lib/store";

const Body = z.object({
  dominio: z.string().min(5).max(12),
  serviceId: z.string().min(1),
  email: z.email().max(200),
  nombre: z.string().trim().max(120).optional().default(""),
  provincia: z.string().trim().max(60).optional().default(""),
  aceptaTerminos: z.literal(true),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisá los datos ingresados." }, { status: 400 });
  const b = parsed.data;

  const dominio = normalizarDominio(b.dominio);
  if (!esDominioValido(dominio)) return NextResponse.json({ error: "El dominio no tiene un formato válido." }, { status: 400 });

  const svc = getServiceDef(b.serviceId);
  const store = getStore();
  // El precio siempre sale de la base, nunca del navegador.
  const price = (await store.listPrices()).find((p) => p.id === b.serviceId);
  if (!svc || !price || !price.activo) return NextResponse.json({ error: "Ese servicio no está disponible." }, { status: 400 });

  const order = await store.createOrder({
    dominio,
    service_id: svc.id,
    email: b.email.trim().toLowerCase(),
    nombre: b.nombre || null,
    provincia: b.provincia || null,
    precio: price.precio,
    costo: price.costo,
  });

  if (config.paymentsMode === "demo") {
    return NextResponse.json({ orderId: order.id, redirectUrl: `/demo/checkout/${order.id}?t=${order.access_token}` });
  }
  try {
    const { preferenceId, url } = await createCheckout(order, svc.nombre);
    await store.setPreference(order.id, preferenceId);
    return NextResponse.json({ orderId: order.id, redirectUrl: url });
  } catch (e) {
    console.error("[orders] error creando preferencia", e);
    return NextResponse.json({ error: "No pudimos iniciar el pago. Probá de nuevo en unos minutos." }, { status: 502 });
  }
}
