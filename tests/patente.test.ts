import { describe, expect, it } from "vitest";
import { esDominioValido, formatearDominio, normalizarDominio } from "@/lib/patente";

describe("dominio", () => {
  it.each(["AB123CD", "ab 123 cd", "ABC123", "A123BCD", "123ABC", "ab-123-cd"])("acepta %s", (d) => expect(esDominioValido(d)).toBe(true));
  it.each(["", "AB12CD", "1234567", "ABCDEFG", "AB123C", "ABC1234"])("rechaza %s", (d) => expect(esDominioValido(d)).toBe(false));
  it("normaliza y formatea", () => {
    expect(normalizarDominio(" ab-123 cd ")).toBe("AB123CD");
    expect(formatearDominio("ab123cd")).toBe("AB 123 CD");
    expect(formatearDominio("abc123")).toBe("ABC 123");
    expect(formatearDominio("a123bcd")).toBe("A 123 BCD");
  });
});
