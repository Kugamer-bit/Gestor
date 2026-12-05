import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderWithToken } from "@/lib/access";
import { getServiceDef } from "@/lib/catalog";
import { formatARS } from "@/lib/money";
import { formatearDominio } from "@/lib/patente";
import ReportView from "@/components/ReportView";
import StatusPoller from "@/components/StatusPoller";

export const dynamic = "force-dynamic";

export default async function PedidoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { id } = await params;
  const { t } = await searchParams;
  const order = await getOrderWithToken(id, t);
  if (!order) notFound();
  const svc = getServiceDef(order.service_id);
  const waiting = order.status === "pending_payment" || order.status === "processing";

  return (
    <main>
      <section>
        <div className="wrap narrow">
          <p className="muted" style={{ margin: 0 }}>Pedido {order.id.slice(0, 8).toUpperCase()}</p>
          <h1 style={{ fontSize: "clamp(28px,4vw,40px)", margin: "6px 0 16px" }}>
            {order.status === "completed" && "Tu informe está listo"}
            {order.status === "pending_payment" && "Esperando la confirmación del pago"}
            {order.status === "processing" && "Pago acreditado. Estamos consultando"}
            {order.status === "payment_rejected" && "El pago fue rechazado"}
            {order.status === "failed" && "Tuvimos un problema con la consulta"}
          </h1>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="sum">
              <div className="row"><span>Dominio</span><span><b>{formatearDominio(order.dominio)}</b></span></div>
              <div className="row"><span>Servicio</span><span>{svc?.nombre ?? order.service_id}</span></div>
              <div className="row"><span>Total</span><span>{formatARS(order.precio)}</span></div>
              <div className="row"><span>Correo</span><span>{order.email}</span></div>
            </div>
          </div>

          {waiting && (
            <p><span className="spinner" />{order.status === "pending_payment"
              ? "Mercado Pago todavía no nos confirmó el pago. Esta página se actualiza sola."
              : "Estamos generando el informe. Tarda unos segundos."}</p>
          )}
          {order.status === "payment_rejected" && (
            <p className="err-box">No se hizo ninguna consulta ni se cobró el servicio. Podés <Link href="/">intentar de nuevo</Link> con otro medio de pago.</p>
          )}
          {order.status === "failed" && (
            <p className="err-box">Tu pago está registrado. Vamos a reintentar la consulta y te enviamos el informe por correo apenas esté.</p>
          )}
          {order.status === "completed" && order.report && (
            <>
              <div className="actions" style={{ marginBottom: 16 }}>
                <a className="btn" href={`/api/orders/${order.id}/pdf?t=${order.access_token}`}>Descargar PDF</a>
                <Link className="btn ghost" href="/">Nueva consulta</Link>
              </div>
              <ReportView report={order.report} />
              <p className="muted" style={{ fontSize: 14 }}>También te lo enviamos a {order.email}.</p>
            </>
          )}
          {waiting && <StatusPoller orderId={order.id} token={order.access_token} status={order.status} />}
        </div>
      </section>
    </main>
  );
}
