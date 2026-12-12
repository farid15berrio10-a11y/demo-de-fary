-- Esquema relacional listo para Lovable Cloud (no aplicado todavía)
create table plantas (id text primary key, nombre text not null, region text);
create table maquinas (id text primary key, planta_id text references plantas(id), referencia text, nombre text, tipo text, ubicacion text, salud int, ultimo_mantenimiento date, proveedor text, ubicacion_bodega text, eta_horas int, perdida_hora numeric, modelo_prediccion text);
create table componentes_despiece (id uuid primary key default gen_random_uuid(), maquina_id text references maquinas(id) on delete cascade, nombre text, parte text, salud int);
create table nodos_cascada (id uuid primary key default gen_random_uuid(), maquina_id text references maquinas(id) on delete cascade, etiqueta text, tipo text, salud text, padre_id uuid references nodos_cascada(id));
create table inventario_repuestos (sku text primary key, nombre text, proveedor text, cantidad int, minimo int, caducidad text, ubicacion text, estado text, categoria text, costo_unitario numeric);
create table repuesto_maquina (sku text references inventario_repuestos(sku), maquina_id text references maquinas(id), primary key (sku, maquina_id));
create table tickets_mantenimiento (id int primary key, titulo text, tipo text check (tipo in ('issue','pr','closed')), etiquetas text[], responsable text, tecnico text, planta_id text references plantas(id), maquina_id text references maquinas(id), abierto date, validado boolean default false);
create table eventos_ticket (id uuid primary key default gen_random_uuid(), ticket_id int references tickets_mantenimiento(id) on delete cascade, autor text, texto text, tipo text, creado_en timestamptz default now());
create table proveedores_ia (id text primary key, nombre text, tipo text, eta_horas int, costo numeric, calificacion numeric, distancia_km int, certificacion text);
create table metricas_financieras (mes date primary key, produccion numeric, ahorro numeric, horas_paro_reactiva numeric, horas_paro_predictiva numeric, eficiencia int);
