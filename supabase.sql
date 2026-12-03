-- ============================================================
-- Trayectorias Vitales: base de datos y archivos en Supabase
-- Pegue TODO este archivo en: Supabase → SQL Editor → New query → Run
-- Se puede ejecutar varias veces sin error (rehace las reglas).
-- ============================================================

-- ---------- Tablas ----------
create table if not exists public.admins (
  email text primary key                       -- correo del administrador, en minúsculas
);

create table if not exists public.envios (
  uid uuid primary key references auth.users on delete cascade,
  radicado text not null,
  creado bigint not null,
  actualizado bigint,
  estado text not null default 'recibida',
  nota text default '',
  d jsonb not null,                            -- datos personales
  modalidad text,
  texto text,
  audio jsonb,                                 -- {path, mime, nombre, bytes}
  fotos jsonb not null default '[]',           -- [{path, cat, pie}]
  terceros boolean default false,
  consentimiento jsonb not null,               -- incluye la firma (imagen en texto): se conserva siempre
  archivos_hasta bigint,                       -- fecha en que se borran fotos y audio originales
  archivos_borrados boolean default false,
  pub uuid
);

create table if not exists public.publicadas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  autor text,
  resumen text,
  texto text,
  video jsonb,                                 -- {url, mime}
  youtube text,
  portada text,
  fotos jsonb not null default '[]',           -- [{url, pie}] (copias permanentes)
  envio uuid,
  publicado bigint not null,
  medios jsonb
);

create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  story uuid not null references public.publicadas on delete cascade,
  uid uuid not null,
  nombre text,
  text text not null,
  at bigint not null,
  status text not null default 'pendiente',    -- ok | pendiente | oculto
  revisado boolean default false
);
create index if not exists comentarios_story on public.comentarios (story);

create table if not exists public.reportes (
  id uuid primary key default gen_random_uuid(),
  cid uuid not null references public.comentarios on delete cascade,
  story uuid,
  uid uuid not null default auth.uid(),
  at bigint
);

create table if not exists public.limites (
  uid uuid primary key,
  last bigint
);

-- ---------- ¿Quién es administrador? ----------
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.admins where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- ---------- Seguridad por filas ----------
alter table public.admins      enable row level security;
alter table public.envios      enable row level security;
alter table public.publicadas  enable row level security;
alter table public.comentarios enable row level security;
alter table public.reportes    enable row level security;
alter table public.limites     enable row level security;

-- admins: cada persona solo puede comprobar si su propio correo está en la lista
drop policy if exists "admin ve su fila" on public.admins;
create policy "admin ve su fila" on public.admins for select
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- envios: cada persona crea y ve el suyo; el administrador ve y gestiona todos
drop policy if exists "envios leer" on public.envios;
create policy "envios leer" on public.envios for select using (uid = auth.uid() or public.is_admin());
drop policy if exists "envios crear" on public.envios;
create policy "envios crear" on public.envios for insert with check (uid = auth.uid() and estado = 'recibida');
drop policy if exists "envios actualizar" on public.envios;
create policy "envios actualizar" on public.envios for update
  using (public.is_admin() or (uid = auth.uid() and estado = 'recibida'))
  with check (public.is_admin() or (uid = auth.uid() and estado = 'recibida'));
drop policy if exists "envios borrar" on public.envios;
create policy "envios borrar" on public.envios for delete using (public.is_admin());

-- publicadas: las ve todo el mundo; solo el administrador publica
drop policy if exists "publicadas leer" on public.publicadas;
create policy "publicadas leer" on public.publicadas for select using (true);
drop policy if exists "publicadas crear" on public.publicadas;
create policy "publicadas crear" on public.publicadas for insert with check (public.is_admin());
drop policy if exists "publicadas editar" on public.publicadas;
create policy "publicadas editar" on public.publicadas for update using (public.is_admin());
drop policy if exists "publicadas borrar" on public.publicadas;
create policy "publicadas borrar" on public.publicadas for delete using (public.is_admin());

-- comentarios: los crea SOLO el servidor (/api/comentar) tras moderarlos
drop policy if exists "comentarios leer" on public.comentarios;
create policy "comentarios leer" on public.comentarios for select
  using (status = 'ok' or uid = auth.uid() or public.is_admin());
drop policy if exists "comentarios moderar" on public.comentarios;
create policy "comentarios moderar" on public.comentarios for update using (public.is_admin());
drop policy if exists "comentarios borrar" on public.comentarios;
create policy "comentarios borrar" on public.comentarios for delete using (public.is_admin());

-- reportes
drop policy if exists "reportes crear" on public.reportes;
create policy "reportes crear" on public.reportes for insert with check (uid = auth.uid());
drop policy if exists "reportes leer" on public.reportes;
create policy "reportes leer" on public.reportes for select using (public.is_admin());
drop policy if exists "reportes borrar" on public.reportes;
create policy "reportes borrar" on public.reportes for delete using (public.is_admin());

-- limites: sin acceso desde la app (solo el servidor)

-- ---------- Archivos ----------
-- envios: privado, máx. 20 MB por archivo (fotos y audios originales; se borran a los 7 días)
-- publicas: público, máx. 50 MB (portadas, fotos publicadas y videos)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('envios',   'envios',   false, 20971520, array['image/*','audio/*','video/*']),
  ('publicas', 'publicas', true,  52428800, array['image/*','video/*'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "envios subir propio" on storage.objects;
create policy "envios subir propio" on storage.objects for insert to authenticated
  with check (bucket_id = 'envios' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "envios ver propio o admin" on storage.objects;
create policy "envios ver propio o admin" on storage.objects for select to authenticated
  using (bucket_id = 'envios' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "envios borrar admin" on storage.objects;
create policy "envios borrar admin" on storage.objects for delete to authenticated
  using (bucket_id = 'envios' and public.is_admin());

drop policy if exists "publicas subir admin" on storage.objects;
create policy "publicas subir admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'publicas' and public.is_admin());
drop policy if exists "publicas editar admin" on storage.objects;
create policy "publicas editar admin" on storage.objects for update to authenticated
  using (bucket_id = 'publicas' and public.is_admin());
drop policy if exists "publicas borrar admin" on storage.objects;
create policy "publicas borrar admin" on storage.objects for delete to authenticated
  using (bucket_id = 'publicas' and public.is_admin());

-- ---------- Administradores ----------
-- Cambie el correo y ejecute esta línea una vez por cada administrador:
-- insert into public.admins (email) values ('coordinacion@universidad.edu.co');
