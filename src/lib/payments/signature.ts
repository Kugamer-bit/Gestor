import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Valida el header x-signature de las notificaciones de Mercado Pago.
 * Formato: "ts=<timestamp>,v1=<hmac>". El manifiesto firmado es
 * "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" con HMAC-SHA256 y la
 * clave secreta configurada en "Tus integraciones > Webhooks".
 * Se omiten las partes que no vienen en la notificación.
 */
export function verifyMpSignature(opts: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
  /** Tolerancia en segundos para el ts (0 = no verificar antigüedad). */
  maxAgeSeconds?: number;
  now?: number;
}): boolean {
  const { xSignature, xRequestId, dataId, secret } = opts;
  if (!xSignature || !secret) return false;

  let ts: string | undefined;
  let v1: string | undefined;
  for (const part of xSignature.split(",")) {
    const [k, v] = part.split("=").map((s) => s.trim());
    if (k === "ts") ts = v;
    if (k === "v1") v1 = v;
  }
  if (!ts || !v1) return false;

  // Si data.id es alfanumérico, MP lo firma en minúsculas.
  const id = dataId ? (/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId) : null;
  let manifest = "";
  if (id) manifest += `id:${id};`;
  if (xRequestId) manifest += `request-id:${xRequestId};`;
  manifest += `ts:${ts};`;

  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(v1, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  if (opts.maxAgeSeconds) {
    const tsNum = Number(ts);
    const tsMs = tsNum > 1e12 ? tsNum : tsNum * 1000;
    const now = opts.now ?? Date.now();
    if (Math.abs(now - tsMs) > opts.maxAgeSeconds * 1000) return false;
  }
  return true;
}
