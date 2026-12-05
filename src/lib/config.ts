export const config = {
  get baseUrl() {
    return (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  },
  get paymentsMode(): "mercadopago" | "demo" {
    return process.env.MP_ACCESS_TOKEN ? "mercadopago" : "demo";
  },
  get mpAccessToken() {
    return process.env.MP_ACCESS_TOKEN ?? "";
  },
  get mpWebhookSecret() {
    return process.env.MP_WEBHOOK_SECRET ?? "";
  },
};
