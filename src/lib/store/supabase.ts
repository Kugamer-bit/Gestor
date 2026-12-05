import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import type { Order, ServicePrice } from "../types";
import type { Store } from "./types";

/** Implementación sobre Supabase (Postgres). Usa la service role key: sólo en el servidor. */
export function createSupabaseStore(url: string, serviceKey: string): Store {
  const db: SupabaseClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  const check = <T>(r: { data: T; error: { message: string } | null }): T => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };

  return {
    kind: "supabase",
    async listPrices() {
      return (check(await db.from("services").select("*").order("id")) ?? []) as ServicePrice[];
    },
    async updatePrice(id, data) {
      check(await db.from("services").update({ ...data, updated_at: new Date().toISOString() }).eq("id", id));
    },
    async createOrder(data) {
      return check(
        await db
          .from("orders")
          .insert({ ...data, access_token: randomBytes(24).toString("base64url") })
          .select()
          .single(),
      ) as Order;
    },
    async getOrder(id) {
      return check(await db.from("orders").select("*").eq("id", id).maybeSingle()) as Order | null;
    },
    async listOrders(limit = 100) {
      return check(await db.from("orders").select("*").order("created_at", { ascending: false }).limit(limit)) as Order[];
    },
    async setPreference(id, preferenceId) {
      check(await db.from("orders").update({ mp_preference_id: preferenceId }).eq("id", id));
    },
    async claimOrder(id, from, patch) {
      // Un único UPDATE ... WHERE status IN (...) RETURNING: atómico en Postgres.
      const data = check(
        await db
          .from("orders")
          .update({ ...patch, status: "processing" })
          .eq("id", id)
          .in("status", from)
          .select()
          .maybeSingle(),
      );
      return (data as Order | null) ?? null;
    },
    async updateOrder(id, patch) {
      check(await db.from("orders").update(patch).eq("id", id));
    },
    async logPaymentEvent(ev) {
      check(await db.from("payment_events").insert(ev));
    },
    async saveReport(id, report) {
      check(await db.from("orders").update({ report }).eq("id", id));
    },
  };
}
