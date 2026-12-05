import { MockProvider } from "./mock";
import type { VehicleDataProvider } from "./types";

/**
 * Elige el proveedor según DATA_PROVIDER. Hoy sólo existe "mock".
 * Para sumar el agregador real: crear p. ej. ./chasis.ts que implemente
 * VehicleDataProvider y agregar el caso acá.
 */
export function getProvider(): VehicleDataProvider {
  const name = process.env.DATA_PROVIDER ?? "mock";
  switch (name) {
    case "mock":
      return new MockProvider();
    default:
      throw new Error(`Proveedor de datos desconocido: ${name}`);
  }
}

export type { VehicleDataProvider };
