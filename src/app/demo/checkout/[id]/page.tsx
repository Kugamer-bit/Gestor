import { notFound } from "next/navigation";
import { getOrderWithToken } from "@/lib/access";
import { getServiceDef } from "@/lib/catalog";
import { config } from "@/lib/config";
import { formatARS } from "@/lib/money";
import { formatearDominio } from "@/lib/patente";
import DemoCheckout from "@/components/DemoCheckout";

export const dynamic = "force-dynamic";

/** Reemplaza a Mercado Pago cuando no hay MP_ACCESS_TOKEN. No existe en modo real. */
export default async function DemoCheckoutPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  if (config.paymentsMode !== "demo") notFound();
  const { id } = await params;
  const { t } = await searchParams;
  const order = await getOrderWithToken(id, t);
  if (!order) notFound();
  return (
    <main>
      <section>
        <div className="wrap">
          <div className="mpbox">
            <div className="mph"><span>Checkout de prueba</span><span>{formatARS(order.precio)}</span></div>
            <div className="mpb">
              <p className="sup" style={{ margin: 0 }}>Modo demo: no hay credenciales de Mercado Pago configuradas. Este paso simula el webhook de pago y no cobra nada.</p>
              <div>{getServiceDef(order.service_id)?.nombre} · <b>{formatearDominio(order.dominio)}</b></div>
              <DemoCheckout orderId={order.id} token={order.access_token} />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
