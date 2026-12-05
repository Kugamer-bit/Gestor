import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "gao_admin";

function adminPassword(): string | null {
  const p = process.env.ADMIN_PASSWORD;
  if (p) return p;
  // Sin contraseña configurada sólo se permite entrar en desarrollo.
  return process.env.NODE_ENV === "production" ? null : "admin";
}

function sign(value: string) {
  const secret = process.env.ADMIN_SESSION_SECRET || adminPassword() || "";
  return createHmac("sha256", secret).update(value).digest("hex");
}

function safeEq(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(input: string): boolean {
  const p = adminPassword();
  return !!p && safeEq(input, p);
}

export async function startAdminSession() {
  const exp = String(Date.now() + 12 * 3600 * 1000);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 3600,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!adminPassword()) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  return !!exp && !!sig && safeEq(sig, sign(exp)) && Number(exp) > Date.now();
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export function usingDefaultPassword() {
  return !process.env.ADMIN_PASSWORD && process.env.NODE_ENV !== "production";
}
