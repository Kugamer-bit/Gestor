import type { NextConfig } from "next";

// cacheComponents queda apagado a propósito: casi todas las páginas del MVP
// leen datos por request (precios, estado del pedido, admin) y el modelo
// clásico con `dynamic = "force-dynamic"` es más simple de mantener.
const nextConfig: NextConfig = {};

export default nextConfig;
