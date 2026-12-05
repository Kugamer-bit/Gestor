-- Gestoría Automotor Online: esquema inicial del MVP.
-- Todas las tablas se acceden sólo desde el servidor con la service role key.
-- RLS habilitado y sin políticas: la clave anónima no puede leer ni escribir nada.

create table if not exists public.services (
  id text primary key,
  precio integer not null check (precio > 0),         -- precio final al cliente, en pesos
  costo integer not null default 0 check (costo >= 0), -- costo estimado del proveedor (interno)
  activo boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Precios de EJEMPLO. Ajustar desde /admin.
insert into public.services (id, precio, costo) values
  ('multas', 20000, 3500),
  ('patentes', 18000, 3000),
  ('paquete-venta', 32000, 6500)
on conflict (id) do nothing;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  access_token text not null,
  dominio text not null,
  service_id text not null references public.services(id),
  email text not null,
  nombre text,
  provincia text,
  precio integer not null,
  costo integer not null default 0,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','payment_rejected','processing','completed','failed')),
  mp_preference_id text,
  mp_payment_id text unique,   -- un pago acreditado sólo puede habilitar un pedido
  report jsonb,
  error text,
  email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  completed_at timestamptz
);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

create table if not exists public.payment_events (
  id bigserial primary key,
  mp_payment_id text not null,
  order_id uuid references public.orders(id),
  status text not null,
  amount numeric,
  raw jsonb,
  received_at timestamptz not null default now()
);
create index if not exists payment_events_payment_idx on public.payment_events (mp_payment_id);

alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.payment_events enable row level security;
