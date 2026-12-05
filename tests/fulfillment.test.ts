import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyPayment, fulfillOrder, retryOrder } from "@/lib/fulfillment";
import { createMemoryStore } from "@/lib/store/memory";
import { getStore, setStoreForTests } from "@/lib/store";
import * as providers from "@/lib/providers";
import { buildReportPdf } from "@/lib/report/pdf";

const pay = (orderId: string, over: Partial<Parameters<typeof applyPayment>[0]> = {}) => ({
  id: "111",
  status: "approved",
  amount: 20000,
  currency: "ARS",
  externalReference: orderId,
  raw: {},
  ...over,
});

async function newOrder(service_id = "multas", precio = 20000) {
  return getStore().createOrder({ dominio: "AB123CD", service_id, email: "a@b.com", nombre: null, provincia: "Buenos Aires", precio, costo: 3500 });
}

describe("pago y ejecución", () => {
  beforeEach(() => {
    setStoreForTests(createMemoryStore());
    vi.restoreAllMocks();
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  it("un pago aprobado reclama el pedido una sola vez aunque llegue repetido", async () => {
    const o = await newOrder();
    const results = await Promise.all([applyPayment(pay(o.id)), applyPayment(pay(o.id)), applyPayment(pay(o.id))]);
    expect(results.filter((r) => r.result === "claimed")).toHaveLength(1);
    expect(results.filter((r) => r.result === "already_processed")).toHaveLength(2);
    const saved = await getStore().getOrder(o.id);
    expect(saved?.status).toBe("processing");
    expect(saved?.mp_payment_id).toBe("111");
  });

  it("no ejecuta si el monto es menor al precio", async () => {
    const o = await newOrder();
    expect((await applyPayment(pay(o.id, { amount: 100 }))).result).toBe("amount_mismatch");
    expect((await getStore().getOrder(o.id))?.status).toBe("pending_payment");
  });

  it("pago rechazado y luego aprobado (reintento con otro medio)", async () => {
    const o = await newOrder();
    expect((await applyPayment(pay(o.id, { id: "1", status: "rejected" }))).result).toBe("rejected");
    expect((await getStore().getOrder(o.id))?.status).toBe("payment_rejected");
    expect((await applyPayment(pay(o.id, { id: "2" }))).result).toBe("claimed");
  });

  it("ignora pagos pendientes y referencias desconocidas", async () => {
    const o = await newOrder();
    expect((await applyPayment(pay(o.id, { status: "in_process" }))).result).toBe("ignored");
    expect((await applyPayment(pay("no-es-uuid"))).result).toBe("unknown_order");
  });

  it("completa el pedido con informe y genera el PDF", async () => {
    const o = await newOrder("paquete-venta", 32000);
    const r = await applyPayment(pay(o.id, { amount: 32000 }));
    if (r.result !== "claimed") throw new Error("no reclamado");
    await fulfillOrder(r.order);
    const done = await getStore().getOrder(o.id);
    expect(done?.status).toBe("completed");
    expect(done?.report?.resultados.map((x) => x.tipo)).toEqual(["multas", "patentes"]);
    expect(done?.report?.esSimulado).toBe(true);
    const pdf = await buildReportPdf(done!, "Paquete para vender", done!.report!);
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
  });

  it("si el proveedor falla queda en failed y se puede reintentar", async () => {
    const o = await newOrder();
    const spy = vi.spyOn(providers, "getProvider").mockImplementation(() => {
      throw new Error("proveedor caído");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await applyPayment(pay(o.id));
    if (r.result !== "claimed") throw new Error("no reclamado");
    await fulfillOrder(r.order);
    expect((await getStore().getOrder(o.id))?.status).toBe("failed");
    spy.mockRestore();
    expect(await retryOrder(o.id)).toBe(true);
    expect((await getStore().getOrder(o.id))?.status).toBe("completed");
    expect(await retryOrder(o.id)).toBe(false);
  });
});
