import { formatARS } from "@/lib/money";
import type { ReportData } from "@/lib/types";

const f = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

export default function ReportView({ report }: { report: ReportData }) {
  return (
    <div className="report">
      {report.esSimulado && <div className="wm">Datos simulados: informe de prueba, no corresponde a ninguna fuente oficial.</div>}
      {report.resultados.map((r) =>
        r.tipo === "multas" ? (
          <div key="multas" style={{ marginBottom: 16 }}>
            <h3 style={{ margin: "8px 0 6px" }}>Multas e infracciones</h3>
            {r.multas.length === 0 ? (
              <p>No se registran infracciones en las jurisdicciones consultadas.</p>
            ) : (
              <div className="scroll">
                <table>
                  <thead><tr><th>Jurisdicción</th><th>Fecha</th><th>Detalle</th><th>Estado</th><th className="n">Importe</th></tr></thead>
                  <tbody>
                    {r.multas.map((m, i) => (
                      <tr key={i}><td>{m.jurisdiccion}</td><td>{f(m.fecha)}</td><td>{m.detalle}</td><td>{m.estado}</td><td className="n">{formatARS(m.importe)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div key="patentes" style={{ marginBottom: 16 }}>
            <h3 style={{ margin: "8px 0 6px" }}>Deuda de patentes</h3>
            <p style={{ margin: "0 0 6px" }}>
              Administración {r.administracion === "municipal" ? "municipalizada" : "provincial"}: {r.organismo}
            </p>
            {r.cuotas.length === 0 ? (
              <p>No se registra deuda de patentes.</p>
            ) : (
              <div className="scroll">
                <table>
                  <thead><tr><th>Período</th><th>Vencimiento</th><th className="n">Importe</th></tr></thead>
                  <tbody>
                    {r.cuotas.map((c, i) => (
                      <tr key={i}><td>{c.periodo}</td><td>{f(c.vencimiento)}</td><td className="n">{formatARS(c.importe)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ),
      )}
      {report.incluyeGuiaVenta && <p><b>Incluye guía de documentación para vender</b> (en el PDF).</p>}
    </div>
  );
}
