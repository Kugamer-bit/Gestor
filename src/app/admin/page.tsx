import { requireAdmin } from "@/lib/admin-auth";
import { MP_FEE_ESTIMADA, SERVICES, getServiceDef } from "@/lib/catalog";
import { config } from "@/lib/config";
import { formatARS } from "@/lib/money";
import { formatearDominio } from "@/lib/patente";
import { getStore } from "@/lib/store";
import { logout, retry, updatePrice } from "./actions";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  pending_payment: "Esperando pago",
  payment_rejected: "Pago rechazado",
  processing: "Procesando",
  completed: "Completado",
  failed: "Falló",
};

export default async function AdminPage() {
  await requireAdmin();
  const store = getStore();
  const [orders, prices] = await Promise.all([store.listOrders(200), store.listPrices()]);

  const pagados = orders.filter((o) => o.paid_at);
  const ingresos = pagados.reduce((a, o) => a + o.precio, 0);
  const costos = pagados.reduce((a, o) => a + o.costo, 0);
  const comision = ingresos * MP_FEE_ESTIMADA;
  const margen = ingresos - costos - comision;
  const fallidos = orders.filter((o) => o.status === "failed").length;
  const conversion = orders.length ? Math.round((pagados.length / orders.length) * 100) : 0;
  const fecha = (iso: string) => new Date(iso).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

  return (
    <main>
      <section>
        <div className="wrap">
          <div className="sec-h">
            <h1 style={{ fontSize: 32 }}>Panel de administración</h1>
            <form action={logout}><button className="btn ghost sm">Salir</button></form>
          </div>
          <p className="muted" style={{ marginTop: -8 }}>
            Base: <b>{store.kind === "memory" ? "en memoria (se borra al reiniciar)" : "Supabase"}</b> · Pagos: <b>{config.paymentsMode === "demo" ? "demo" : "Mercado Pago"}</b> · Proveedor: <b>{process.env.DATA_PROVIDER ?? "mock"}</b>
          </p>

          <div className="kpis">
            <div className="kpi"><b>{pagados.length}</b><span>pedidos pagados (de {orders.length})</span></div>
            <div className="kpi"><b>{conversion}%</b><span>conversión pedido → pago</span></div>
            <div className="kpi"><b>{formatARS(ingresos)}</b><span>ingresos</span></div>
            <div className="kpi"><b>{formatARS(margen)}</b><span>margen estimado</span></div>
            <div className="kpi"><b>{fallidos}</b><span>fallidos a reintentar</span></div>
          </div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: -8 }}>
            Margen = ingresos − costo de proveedor − comisión MP estimada ({(MP_FEE_ESTIMADA * 100).toFixed(2)}%). Valores de ejemplo.
          </p>

          <h2 style={{ margin: "28px 0 12px" }}>Precios</h2>
          <p className="sup">Precios de ejemplo. Ajustalos antes de salir a producción.</p>
          <div className="scroll">
            <table className="adm">
              <thead><tr><th>Servicio</th><th className="n">Precio final</th><th className="n">Costo proveedor</th><th className="n">Margen bruto</th><th>Activo</th><th /></tr></thead>
              <tbody>
                {SERVICES.map((s) => {
                  const p = prices.find((x) => x.id === s.id);
                  if (!p) return null;
                  const formId = `price-${s.id}`;
                  return (
                    <tr key={s.id}>
                      <td>{s.nombre}<form id={formId} action={updatePrice}><input type="hidden" name="id" value={s.id} /></form></td>
                      <td className="n"><input form={formId} name="precio" type="number" min={1} step={1} defaultValue={p.precio} aria-label={`Precio ${s.nombre}`} /></td>
                      <td className="n"><input form={formId} name="costo" type="number" min={0} step={1} defaultValue={p.costo} aria-label={`Costo ${s.nombre}`} /></td>
                      <td className="n">{formatARS(p.precio - p.costo - p.precio * MP_FEE_ESTIMADA)}</td>
                      <td><input form={formId} name="activo" type="checkbox" defaultChecked={p.activo} aria-label={`Activo ${s.nombre}`} style={{ width: "auto" }} /></td>
                      <td><button form={formId} className="btn sm">Guardar</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2 style={{ margin: "28px 0 12px" }}>Pedidos</h2>
          {orders.length === 0 ? (
            <p className="muted">Todavía no hay pedidos.</p>
          ) : (
            <div className="scroll">
              <table className="adm">
                <thead><tr><th>Fecha</th><th>Pedido</th><th>Dominio</th><th>Servicio</th><th>Correo</th><th className="n">Precio</th><th>Estado</th><th>Pago MP</th><th>Mail</th><th /></tr></thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>{fecha(o.created_at)}</td>
                      <td><a href={`/pedido/${o.id}?t=${o.access_token}`}>{o.id.slice(0, 8).toUpperCase()}</a></td>
                      <td>{formatearDominio(o.dominio)}</td>
                      <td>{getServiceDef(o.service_id)?.nombre ?? o.service_id}</td>
                      <td>{o.email}</td>
                      <td className="n">{formatARS(o.precio)}</td>
                      <td><span className={`badge ${o.status}`}>{STATUS[o.status] ?? o.status}</span>{o.error && <div className="muted" style={{ fontSize: 12, whiteSpace: "normal", maxWidth: 260 }}>{o.error}</div>}</td>
                      <td>{o.mp_payment_id ?? "—"}</td>
                      <td>{o.email_sent_at ? "Enviado" : o.status !== "completed" ? "—" : process.env.RESEND_API_KEY ? "No enviado" : "Demo (sólo log)"}</td>
                      <td>{o.status === "failed" && <form action={retry}><input type="hidden" name="id" value={o.id} /><button className="btn sm">Reintentar</button></form>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
