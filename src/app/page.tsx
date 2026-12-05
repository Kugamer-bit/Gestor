import { SERVICES } from "@/lib/catalog";
import { getStore } from "@/lib/store";
import Wizard, { type WizardService } from "@/components/Wizard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const prices = await getStore().listPrices();
  const services: WizardService[] = SERVICES.flatMap((s) => {
    const p = prices.find((x) => x.id === s.id);
    if (!p || !p.activo) return [];
    return [{ id: s.id, nombre: s.nombre, descripcion: s.descripcion, items: s.items, precio: p.precio, esPaquete: !!s.esPaquete, pidePatentes: s.consultas.includes("patentes") }];
  });
  const sumaIndividual = Object.fromEntries(
    SERVICES.filter((s) => s.esPaquete).map((pk) => [
      pk.id,
      pk.consultas.reduce((a, c) => a + (prices.find((p) => p.id === c)?.precio ?? 0), 0),
    ]),
  );

  return (
    <main>
      <Wizard services={services} sumaIndividual={sumaIndividual} />
      <section id="faq">
        <div className="wrap narrow faq">
          <h2 style={{ marginBottom: 12 }}>Preguntas frecuentes</h2>
          <details>
            <summary>¿Cuándo recibo el informe?</summary>
            <p>Apenas Mercado Pago confirma el pago, hacemos la consulta y el informe queda disponible en la página y en tu correo.</p>
          </details>
          <details>
            <summary>¿Qué pasa si vuelvo de Mercado Pago antes de que se acredite?</summary>
            <p>No pasa nada. La consulta se hace sólo cuando Mercado Pago nos confirma el pago, y se hace una única vez por pago.</p>
          </details>
          <details>
            <summary>¿El informe reemplaza un libre deuda?</summary>
            <p>No. Reúne lo que informan las fuentes consultadas a la fecha. Para trámites que exigen libre deuda oficial hay que pedirlo al organismo.</p>
          </details>
          <details>
            <summary>¿Qué formatos de patente aceptan?</summary>
            <p>Mercosur (AB123CD y motos A123BCD) y el formato anterior (ABC123 y motos 123ABC).</p>
          </details>
        </div>
      </section>
    </main>
  );
}
