"use client";

import { useState } from "react";
import { esDominioValido, formatearDominio, normalizarDominio } from "@/lib/patente";
import { formatARS } from "@/lib/money";

export interface WizardService {
  id: string;
  nombre: string;
  descripcion: string;
  items: string[];
  precio: number;
  esPaquete: boolean;
  pidePatentes: boolean;
}

const PROVINCIAS = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy",
  "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz",
  "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];
const STEPS = ["Dominio", "Servicio", "Datos", "Pago", "Informe"];

export default function Wizard({ services, sumaIndividual }: { services: WizardService[]; sumaIndividual: Record<string, number> }) {
  const [raw, setRaw] = useState("");
  const [dominio, setDominio] = useState<string | null>(null);
  const [domErr, setDomErr] = useState(false);
  const [svcId, setSvcId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [nombre, setNombre] = useState("");
  const [provincia, setProvincia] = useState("Buenos Aires");
  const [acepta, setAcepta] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const norm = normalizarDominio(raw);
  const step = !dominio ? 0 : !svcId ? 1 : 2;
  const svc = services.find((s) => s.id === svcId);

  function submitDominio(e: React.FormEvent) {
    e.preventDefault();
    if (!esDominioValido(norm)) return setDomErr(true);
    setDominio(norm);
    setDomErr(false);
    setTimeout(() => document.getElementById("servicios")?.scrollIntoView({ behavior: "smooth" }), 0);
  }

  function pick(id: string) {
    if (!dominio) {
      setDomErr(true);
      document.getElementById("dom")?.focus();
      return;
    }
    setSvcId(id);
    setTimeout(() => document.getElementById("datos")?.scrollIntoView({ behavior: "smooth" }), 0);
  }

  async function pagar(e: React.FormEvent) {
    e.preventDefault();
    if (!svc || !dominio) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dominio, serviceId: svc.id, email, nombre, provincia: svc.pidePatentes ? provincia : "", aceptaTerminos: acepta }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No pudimos crear el pedido.");
      window.location.assign(data.redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setSending(false);
    }
  }

  const card = (s: WizardService) => (
    <button key={s.id} type="button" className={"card" + (s.esPaquete ? " pack" : "")} aria-pressed={svcId === s.id} onClick={() => pick(s.id)}>
      <h3>{s.nombre}</h3>
      <ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
      <div className="price">
        {formatARS(s.precio)}{" "}
        <small>precio final{sumaIndividual[s.id] ? ` · por separado ${formatARS(sumaIndividual[s.id])}` : ""}</small>
      </div>
    </button>
  );

  return (
    <>
      <div className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Consultá multas y patentes de tu vehículo en minutos</h1>
            <p className="lead">Ingresá el dominio, elegí el servicio, pagá con Mercado Pago y recibí el informe en PDF en la página y en tu correo.</p>
          </div>
          <div className="plate-box">
            <div className="plate" aria-hidden="true">
              <div className="band">REPÚBLICA ARGENTINA</div>
              <div className="flag" />
              <div className="mer" />
              <div className="chars">{norm ? (esDominioValido(norm) ? formatearDominio(norm) : norm) : <span className="ph">AB 123 CD</span>}</div>
            </div>
            <form className="plate-form" onSubmit={submitDominio}>
              <label htmlFor="dom" className="hide">Dominio</label>
              <input id="dom" value={raw} maxLength={10} autoComplete="off" placeholder="AB123CD"
                onChange={(e) => { setRaw(e.target.value); setDomErr(false); if (dominio && normalizarDominio(e.target.value) !== dominio) { setDominio(null); setSvcId(null); } }} />
              <button className="btn light" type="submit">Continuar</button>
            </form>
            <p className={"hint" + (domErr ? " err" : "")} role="status">
              {domErr ? "Ese dominio no tiene un formato válido. Revisá letras y números."
                : dominio ? `Dominio ${formatearDominio(dominio)} listo. Ahora elegí el servicio.`
                : "Aceptamos formato Mercosur (AB123CD, motos A123BCD) y anterior (ABC123, motos 123ABC)."}
            </p>
          </div>
        </div>
      </div>

      <div className="wrap">
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? "on" : i < step ? "done" : ""}><b>{i < step ? "✓" : i + 1}</b>{s}</li>
          ))}
        </ol>
      </div>

      <section id="servicios">
        <div className="wrap">
          <div className="sec-h"><h2>Elegí el servicio</h2></div>
          <div className="svc">{services.filter((s) => !s.esPaquete).map(card)}</div>
          {services.some((s) => s.esPaquete) && (
            <>
              <h3 style={{ margin: "24px 0 12px" }}>Paquetes</h3>
              <div className="svc">{services.filter((s) => s.esPaquete).map(card)}</div>
            </>
          )}
          <p className="muted" style={{ fontSize: 14, marginTop: 16 }}>
            Próximamente: informe de dominio, denuncia de venta y paquete para comprar.
          </p>
        </div>
      </section>

      {svc && dominio && (
        <section id="datos">
          <div className="wrap two">
            <form onSubmit={pagar}>
              <h2 style={{ marginBottom: 16 }}>Tus datos</h2>
              <div className="field">
                <label htmlFor="email">Correo electrónico</label>
                <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@correo.com" autoComplete="email" />
                <small className="muted">Te enviamos el informe a esta dirección.</small>
              </div>
              <div className="field">
                <label htmlFor="nombre">Nombre (opcional)</label>
                <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" maxLength={120} />
              </div>
              {svc.pidePatentes && (
                <div className="field">
                  <label htmlFor="prov">Provincia de radicación</label>
                  <select id="prov" value={provincia} onChange={(e) => setProvincia(e.target.value)}>
                    {PROVINCIAS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
              )}
              <label className="check">
                <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} required />
                <span>Acepto los <a href="/terminos" target="_blank">términos y la política de privacidad</a>. Entiendo que el informe refleja lo que informan las fuentes a la fecha.</span>
              </label>
              {error && <p className="err-box">{error}</p>}
              <div className="actions">
                <button className="btn mp" type="submit" disabled={sending || !acepta}>
                  {sending ? "Redirigiendo…" : `Pagar ${formatARS(svc.precio)} con Mercado Pago`}
                </button>
                <button className="btn ghost" type="button" onClick={() => setSvcId(null)}>Cambiar servicio</button>
              </div>
            </form>
            <aside className="card sum">
              <h3>Resumen</h3>
              <div className="row"><span>Dominio</span><span><b>{formatearDominio(dominio)}</b></span></div>
              <div className="row"><span>Servicio</span><span>{svc.nombre}</span></div>
              <div className="row"><span>Entrega</span><span>Página + correo</span></div>
              <div className="total"><span style={{ fontSize: 16 }}>Total</span><span>{formatARS(svc.precio)}</span></div>
            </aside>
          </div>
        </section>
      )}
    </>
  );
}
