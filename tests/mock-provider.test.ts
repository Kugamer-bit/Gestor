import { describe, expect, it } from "vitest";
import { MockProvider } from "@/lib/providers/mock";

describe("MockProvider", () => {
  it("es determinístico por dominio", async () => {
    const p = new MockProvider();
    const a = await p.consultarMultas({ dominio: "AB123CD", provincia: null });
    const b = await p.consultarMultas({ dominio: "AB123CD", provincia: null });
    expect(a).toEqual(b);
    const c = await p.consultarPatentes({ dominio: "AB123CD", provincia: "Córdoba" });
    expect(["provincial", "municipal"]).toContain(c.administracion);
  });
});
