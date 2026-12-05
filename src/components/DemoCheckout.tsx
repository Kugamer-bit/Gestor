"use client";

import { useState } from "react";

export default function DemoCheckout({ orderId, token }: { orderId: string; token: string }) {
  const [busy, setBusy] = useState(false);
  async function pay(approve: boolean) {
    setBusy(true);
    const r = await fetch("/api/demo/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, token, approve }) });
    const d = await r.json();
    window.location.assign(d.redirectUrl ?? "/");
  }
  return (
    <div className="actions">
      <button className="btn mp" disabled={busy} onClick={() => pay(true)}>Simular pago aprobado</button>
      <button className="btn ghost" disabled={busy} onClick={() => pay(false)}>Simular pago rechazado</button>
    </div>
  );
}
