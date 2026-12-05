import { Resend } from "resend";
import { formatearDominio } from "./patente";
import type { Order } from "./types";

/**
 * Envía el informe por mail. Con RESEND_API_KEY usa Resend; sin ella sólo
 * deja constancia en el log (modo demo).
 */
export async function sendReportEmail(opts: { order: Order; servicioNombre: string; pdf: Uint8Array; link: string }) {
  const { order, servicioNombre, pdf, link } = opts;
  const subject = `Tu informe de ${servicioNombre} - ${formatearDominio(order.dominio)}`;
  const html = `
    <div style="font-family:Arial,sans-serif;color:#10263D;max-width:560px">
      <h2 style="margin:0 0 12px">Tu informe está listo</h2>
      <p>Hola${order.nombre ? " " + escapeHtml(order.nombre) : ""}, adjuntamos el informe de <b>${escapeHtml(servicioNombre)}</b>
      para el dominio <b>${escapeHtml(formatearDominio(order.dominio))}</b>.</p>
      <p>También podés verlo y descargarlo desde <a href="${link}" style="color:#244A6A">este enlace</a>.</p>
      <p style="color:#5b6670;font-size:12px">Gestoría Automotor Online</p>
    </div>`;

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:demo] Para: ${order.email} | Asunto: ${subject} | PDF: ${pdf.byteLength} bytes | Link: ${link}`);
    return { sent: false as const };
  }
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Gestoría Automotor <onboarding@resend.dev>",
    to: order.email,
    subject,
    html,
    attachments: [{ filename: `informe-${order.dominio}.pdf`, content: Buffer.from(pdf) }],
  });
  if (error) throw new Error(`No se pudo enviar el mail: ${error.message}`);
  return { sent: true as const };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
