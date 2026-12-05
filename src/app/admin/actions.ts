"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endAdminSession, requireAdmin, startAdminSession } from "@/lib/admin-auth";
import { getServiceDef } from "@/lib/catalog";
import { retryOrder } from "@/lib/fulfillment";
import { getStore } from "@/lib/store";

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  if (!checkPassword(String(form.get("password") ?? ""))) return "Contraseña incorrecta.";
  await startAdminSession();
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

export async function updatePrice(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const precio = Math.round(Number(form.get("precio")));
  const costo = Math.round(Number(form.get("costo")));
  const activo = form.get("activo") === "on";
  if (!getServiceDef(id) || !Number.isFinite(precio) || precio <= 0 || !Number.isFinite(costo) || costo < 0) return;
  await getStore().updatePrice(id, { precio, costo, activo });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function retry(form: FormData) {
  await requireAdmin();
  await retryOrder(String(form.get("id")));
  revalidatePath("/admin");
}
