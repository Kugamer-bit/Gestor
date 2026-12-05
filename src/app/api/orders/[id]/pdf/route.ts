import { getOrderWithToken } from "@/lib/access";
import { getServiceDef } from "@/lib/catalog";
import { buildReportPdf } from "@/lib/report/pdf";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderWithToken(id, new URL(req.url).searchParams.get("t"));
  if (!order || !order.report) return new Response("Informe no disponible", { status: 404 });
  const svc = getServiceDef(order.service_id);
  const pdf = await buildReportPdf(order, svc?.nombre ?? "Informe", order.report);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="informe-${order.dominio}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
