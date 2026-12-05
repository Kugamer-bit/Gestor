import type { ResultadoMultas, ResultadoPatentes } from "../types";

export interface ConsultaInput {
  dominio: string;
  provincia: string | null;
}

/**
 * Contrato que debe cumplir cualquier proveedor de datos (agregador privado,
 * SUATS, ARBA, municipios...). El resto del sistema sólo conoce esta interfaz.
 */
export interface VehicleDataProvider {
  readonly nombre: string;
  readonly esSimulado: boolean;
  consultarMultas(input: ConsultaInput): Promise<ResultadoMultas>;
  consultarPatentes(input: ConsultaInput): Promise<ResultadoPatentes>;
}
