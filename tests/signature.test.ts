import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyMpSignature } from "@/lib/payments/signature";

const secret = "test-secret";
const sign = (manifest: string) => createHmac("sha256", secret).update(manifest).digest("hex");

describe("verifyMpSignature", () => {
  const ts = "1764960000";
  const v1 = sign(`id:123456;request-id:req-1;ts:${ts};`);

  it("acepta una firma válida", () => {
    expect(verifyMpSignature({ xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "123456", secret })).toBe(true);
  });
  it("rechaza si cambia el id del pago", () => {
    expect(verifyMpSignature({ xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "999", secret })).toBe(false);
  });
  it("rechaza sin header o con otra clave", () => {
    expect(verifyMpSignature({ xSignature: null, xRequestId: "req-1", dataId: "123456", secret })).toBe(false);
    expect(verifyMpSignature({ xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "123456", secret: "otra" })).toBe(false);
  });
  it("pasa a minúsculas los ids alfanuméricos", () => {
    const s = sign(`id:abc123;request-id:r;ts:${ts};`);
    expect(verifyMpSignature({ xSignature: `ts=${ts},v1=${s}`, xRequestId: "r", dataId: "ABC123", secret })).toBe(true);
  });
  it("rechaza notificaciones viejas si se pide antigüedad máxima", () => {
    expect(verifyMpSignature({ xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "123456", secret, maxAgeSeconds: 300, now: Number(ts) * 1000 + 3600_000 })).toBe(false);
  });
});
