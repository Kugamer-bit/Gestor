import { timingSafeEqual } from "node:crypto";
import { getStore } from "./store";

/** Devuelve el pedido sólo si el token del link coincide. */
export async function getOrderWithToken(id: string, token: string | null | undefined) {
  if (!token || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const order = await getStore().getOrder(id);
  if (!order) return null;
  const a = Buffer.from(order.access_token);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b) ? order : null;
}
