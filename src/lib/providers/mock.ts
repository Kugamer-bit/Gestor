import { createHash } from "node:crypto";
import type { Multa, CuotaPatente } from "../types";
import type { ConsultaInput, VehicleDataProvider } from "./types";

/**
 * Proveedor simulado: devuelve datos ficticios pero estables para cada dominio
 * (el mismo dominio siempre da el mismo resultado). Reemplazar por la
 * integración real cuando el agregador entregue credenciales.
 */
export class MockProvider implements VehicleDataProvider {
  readonly nombre = "Proveedor simulado";
  readonly esSimulado = true;

  private rng(seed: string) {
    let h = createHash("sha256").update(seed).digest();
    let i = 0;
    return () => {
      if (i >= h.length - 4) {
        h = createHash("sha256").update(h).digest();
        i = 0;
      }
      const v = h.readUInt32BE(i);
      i += 4;
      return v / 0xffffffff;
    };
  }

  async consultarMultas({ dominio }: ConsultaInput) {
    const r = this.rng("multas:" + dominio);
    const jurisdicciones = ["CABA", "Provincia de Buenos Aires", "Córdoba", "Santa Fe", "Mendoza"];
    const detalles = ["Exceso de velocidad", "Estacionamiento indebido", "Semáforo en rojo", "Falta de VTV", "Uso de celular al conducir"];
    const n = Math.floor(r() * 4); // 0 a 3 multas
    const multas: Multa[] = Array.from({ length: n }, () => {
      const d = new Date(2026, Math.floor(r() * 11), 1 + Math.floor(r() * 27));
      return {
        jurisdiccion: jurisdicciones[Math.floor(r() * jurisdicciones.length)],
        fecha: d.toISOString().slice(0, 10),
        detalle: detalles[Math.floor(r() * detalles.length)],
        importe: Math.round((20000 + r() * 180000) / 100) * 100,
        estado: r() > 0.3 ? "Pendiente de pago" : "En trámite de descargo",
      };
    }).sort((a, b) => a.fecha.localeCompare(b.fecha));
    return { tipo: "multas" as const, fuente: this.nombre, jurisdiccionesConsultadas: jurisdicciones, multas };
  }

  async consultarPatentes({ dominio, provincia }: ConsultaInput) {
    const r = this.rng("patentes:" + dominio);
    const municipal = r() < 0.25;
    const n = Math.floor(r() * 5);
    const cuotas: CuotaPatente[] = Array.from({ length: n }, (_, k) => ({
      periodo: `2026 - cuota ${k + 1}`,
      vencimiento: `2026-${String(2 + k * 2).padStart(2, "0")}-15`,
      importe: Math.round((15000 + r() * 60000) / 100) * 100,
    }));
    const prov = provincia || "Buenos Aires";
    return {
      tipo: "patentes" as const,
      fuente: this.nombre,
      administracion: municipal ? ("municipal" as const) : ("provincial" as const),
      organismo: municipal ? "Municipio de ejemplo" : prov === "Buenos Aires" ? "ARBA" : `Rentas ${prov}`,
      cuotas,
    };
  }
}
