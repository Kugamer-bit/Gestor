import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pending: Promise<unknown>[] = [];
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (fn: () => Promise<unknown>) => pending.push(fn()),
}));
const getPayment = vi.fn();
vi.mock("@/lib/payments/mercadopago", () => ({ getPayment: (id: string) => getPayment(id) }));

import { POST } from "@/app/api/webhooks/mercadopago/route";
import { getStore, setStoreForTests } from "@/lib/store";
import { createMemoryStore } from "@/lib/store/memory";

const SECRET = "whsec-test";
function notify(paymentId: string, opts: { secret?: string } = {}) {
  const ts = String(Math.floor(Date.now() / 1000));
  const reqId = "req-" + Math.random();
  const v1 = createHmac("sha256", opts.secret ?? SECRET).update(`id:${paymentId};request-id:${reqId};ts:${ts};`).digest("hex");
  return new Request(`http://x/api/webhooks/mercadopago?type=payment&data.id=${paymentId}`, {
    method: "POST",
    headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": reqId, "content-type": "application/json" },
    body: JSON.stringify({ type: "payment", action: "payment.updated", data: { id: paymentId } }),
  });
}

describe("webhook de Mercado Pago", () => {
  beforeEach(() => {
    process.env.MP_ACCESS_TOKEN = "TEST-fake";
    process.env.MP_WEBHOOK_SECRET = SECRET;
    setStoreForTests(createMemoryStore());
    getPayment.mockReset();
    pending.length = 0;
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  it("rechaza firmas inválidas sin consultar a MP", async () => {
    const res = await POST(notify("123", { secret: "otra" }));
    expect(res.status).toBe(401);
    expect(getPayment).not.toHaveBeenCalled();
  });

  it("ejecuta la consulta una sola vez aunque MP notifique varias veces", async () => {
    const o = await getStore().createOrder({ dominio: "AB123CD", service_id: "multas", email: "a@b.com", nombre: null, provincia: null, precio: 20000, costo: 0 });
    getPayment.mockResolvedValue({ id: "555", status: "approved", amount: 20000, currency: "ARS", externalReference: o.id, raw: {} });

    const results = [];
    for (let i = 0; i < 3; i++) results.push(await (await POST(notify("555"))).json());
    await Promise.all(pending);

    expect(results.map((r) => r.result)).toEqual(["claimed", "already_processed", "already_processed"]);
    expect(pending).toHaveLength(1);
    expect((await getStore().getOrder(o.id))?.status).toBe("completed");
  });

  it("devuelve 500 si MP no responde, para que reintente", async () => {
    getPayment.mockRejectedValue(new Error("timeout"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(notify("777"))).status).toBe(500);
  });
});
