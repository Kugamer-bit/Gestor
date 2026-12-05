import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatARS } from "../money";
import { formatearDominio } from "../patente";
import type { Order, ReportData } from "../types";

const NAVY = rgb(0x10 / 255, 0x26 / 255, 0x3d / 255);
const BLUE = rgb(0x24 / 255, 0x4a / 255, 0x6a / 255);
const LIGHT = rgb(0xe9 / 255, 0xee / 255, 0xf3 / 255);
const GREY = rgb(0.4, 0.43, 0.47);
const RED = rgb(0.7, 0.15, 0.15);

const fecha = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

const GUIA_VENTA = [
  "Título del automotor y cédula de identificación (verde).",
  "DNI de los titulares y, si corresponde, del cónyuge (asentimiento conyugal).",
  "Formulario 08 firmado y certificado ante escribano, Registro o banco.",
  "Verificación policial vigente (formulario 12) cuando el Registro la exija.",
  "Libre deuda de patentes e infracciones (este informe sirve de referencia, no reemplaza el libre deuda oficial).",
  "Tras la entrega, si el comprador no transfiere, el titular puede hacer la denuncia de venta en el Registro.",
];

/** Genera el informe PDF a partir de los datos guardados en el pedido. */
export async function buildReportPdf(order: Order, servicioNombre: string, report: ReportData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Informe ${order.dominio}`);
  pdf.setAuthor("Gestoría Automotor Online");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const W = 595.28, H = 841.89, M = 48;
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H - M;

  const newPage = () => {
    page = pdf.addPage([W, H]);
    y = H - M;
  };
  const ensure = (h: number) => {
    if (y - h < M + 30) newPage();
  };
  const text = (s: string, x: number, size = 10, f: PDFFont = font, color = NAVY) => page.drawText(s, { x, y, size, font: f, color });
  const wrap = (s: string, size: number, maxW: number, f: PDFFont = font) => {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (f.widthOfTextAtSize(t, size) > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  };
  const para = (s: string, size = 10, color = NAVY, f: PDFFont = font, indent = 0) => {
    for (const line of wrap(s, size, W - 2 * M - indent, f)) {
      ensure(size + 4);
      text(line, M + indent, size, f, color);
      y -= size + 4;
    }
  };
  const heading = (s: string) => {
    ensure(40);
    y -= 10;
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: LIGHT });
    text(s, M + 8, 12, bold);
    y -= 26;
  };
  const table = (cols: { h: string; w: number; right?: boolean }[], rows: string[][]) => {
    const row = (cells: string[], f: PDFFont, color = NAVY) => {
      ensure(16);
      let x = M;
      cells.forEach((c, i) => {
        const col = cols[i];
        let s = c;
        while (f.widthOfTextAtSize(s, 9) > col.w - 6 && s.length > 3) s = s.slice(0, -2) + "…";
        const tx = col.right ? x + col.w - 4 - f.widthOfTextAtSize(s, 9) : x + 2;
        page.drawText(s, { x: tx, y, size: 9, font: f, color });
        x += col.w;
      });
      y -= 6;
      page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LIGHT });
      y -= 10;
    };
    row(cols.map((c) => c.h), bold, BLUE);
    rows.forEach((r) => row(r, font));
  };

  // Encabezado
  page.drawRectangle({ x: 0, y: H - 90, width: W, height: 90, color: NAVY });
  page.drawText("Gestoría Automotor Online", { x: M, y: H - 45, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText(servicioNombre, { x: M, y: H - 66, size: 11, font, color: LIGHT });
  y = H - 120;

  if (report.esSimulado) {
    page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 24, color: rgb(1, 0.95, 0.85) });
    text("DATOS SIMULADOS - Informe de prueba. No corresponde a ninguna fuente oficial.", M + 8, 9.5, bold, RED);
    y -= 32;
  }

  const kv = (k: string, v: string) => {
    text(k, M, 10, font, GREY);
    text(v, M + 120, 10, bold);
    y -= 16;
  };
  kv("Dominio", formatearDominio(order.dominio));
  kv("Pedido", order.id.slice(0, 8).toUpperCase());
  kv("Fecha de emisión", fecha(report.generadoEn));
  if (order.provincia) kv("Provincia", order.provincia);

  for (const r of report.resultados) {
    if (r.tipo === "multas") {
      heading("Multas e infracciones");
      para(`Fuente: ${r.fuente}. Jurisdicciones consultadas: ${r.jurisdiccionesConsultadas.join(", ")}.`, 9, GREY);
      y -= 4;
      if (r.multas.length === 0) para("No se registran infracciones en las jurisdicciones consultadas.", 10, NAVY, bold);
      else {
        table(
          [{ h: "Jurisdicción", w: 120 }, { h: "Fecha", w: 65 }, { h: "Detalle", w: 150 }, { h: "Estado", w: 85 }, { h: "Importe", w: 79, right: true }],
          r.multas.map((m) => [m.jurisdiccion, fecha(m.fecha), m.detalle, m.estado, formatARS(m.importe)]),
        );
        para(`Total informado: ${formatARS(r.multas.reduce((a, m) => a + m.importe, 0))}`, 10, NAVY, bold);
      }
    } else {
      heading("Deuda de patentes");
      para(`Administración: ${r.administracion === "municipal" ? "municipalizada" : "provincial"} (${r.organismo}). Fuente: ${r.fuente}.`, 9, GREY);
      y -= 4;
      if (r.cuotas.length === 0) para("No se registra deuda de patentes.", 10, NAVY, bold);
      else {
        table(
          [{ h: "Período", w: 200 }, { h: "Vencimiento", w: 140 }, { h: "Importe", w: 159, right: true }],
          r.cuotas.map((c) => [c.periodo, fecha(c.vencimiento), formatARS(c.importe)]),
        );
        para(`Total adeudado: ${formatARS(r.cuotas.reduce((a, c) => a + c.importe, 0))}`, 10, NAVY, bold);
      }
    }
  }

  if (report.incluyeGuiaVenta) {
    heading("Guía de documentación para vender");
    GUIA_VENTA.forEach((g) => para("• " + g, 10, NAVY, font, 6));
  }

  y -= 10;
  para(
    "Este informe reúne la información disponible en las fuentes consultadas a la fecha de emisión. Los importes son los informados por cada fuente y pueden variar. No reemplaza el libre deuda oficial emitido por cada organismo.",
    8,
    GREY,
  );

  const pages = pdf.getPages();
  pages.forEach((p, i) =>
    p.drawText(`Página ${i + 1} de ${pages.length}`, { x: W - M - 60, y: 24, size: 8, font, color: GREY }),
  );
  return pdf.save();
}
