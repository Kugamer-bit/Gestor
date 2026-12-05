"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Refresca la página del pedido mientras se espera el pago o la consulta. */
export default function StatusPoller({ orderId, token, status }: { orderId: string; token: string; status: string }) {
  const router = useRouter();
  useEffect(() => {
    let tries = 0;
    const t = setInterval(async () => {
      tries++;
      if (tries > 120) return clearInterval(t); // ~6 minutos
      const r = await fetch(`/api/orders/${orderId}?t=${encodeURIComponent(token)}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      if (d.status !== status) {
        clearInterval(t);
        router.refresh();
      }
    }, 3000);
    return () => clearInterval(t);
  }, [orderId, token, status, router]);
  return null;
}
