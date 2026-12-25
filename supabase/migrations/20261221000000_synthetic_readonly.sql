-- SafeSafar — optional read-only mirror of the synthetic universe.
--
-- This migration is entirely OPTIONAL. SafeSafar runs with zero configuration:
-- every dataset is bundled as JSON in src/data/synthetic and every user action
-- is simulated inside the browser (localStorage). Nothing in this schema holds
-- real incident, facility, patrol, or personal data.
--
-- Apply with the Supabase CLI:
--   supabase db push            (or paste into the SQL editor)
-- Then seed with:
--   npm run seed:synthetic
--
-- Security model:
--   * RLS is enabled on every table.
--   * anon + authenticated may SELECT only. There are no insert, update, or
--     delete policies, and write privileges are revoked explicitly.
--   * Seeding uses the server-side service role key and never ships to the browser.

-- ---------------------------------------------------------------------------
-- 1. Metadata
-- ---------------------------------------------------------------------------

create table if not exists public.ss_meta (
  id text primary key,
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  updated_at timestamptz not null default now()
);

comment on table public.ss_meta is 'SYNTHETIC METADATA — SafeSafar demo universe metadata (version, seed, disclaimers). Not real-world data.';

-- ---------------------------------------------------------------------------
-- 2. Scenario + illustrative map-point datasets
-- ---------------------------------------------------------------------------

create table if not exists public.ss_city_scenarios (
  id text primary key,
  city_code text not null,
  category text not null,
  locality_label text,
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create table if not exists public.ss_city_map_points (
  id text primary key,
  scenario_id text not null,
  time_window text,
  latitude double precision not null check (latitude between 23 and 38),
  longitude double precision not null check (longitude between 60 and 78),
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create table if not exists public.ss_punjab_scenarios (
  id text primary key,
  city_code text not null,
  city_label text,
  category text not null,
  locality_label text,
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create table if not exists public.ss_punjab_map_points (
  id text primary key,
  scenario_id text not null,
  time_window text,
  latitude double precision not null check (latitude between 23 and 38),
  longitude double precision not null check (longitude between 60 and 78),
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_city_scenarios_city_idx on public.ss_city_scenarios (city_code);
create index if not exists ss_city_scenarios_category_idx on public.ss_city_scenarios (category);
create index if not exists ss_city_map_points_scenario_idx on public.ss_city_map_points (scenario_id);
create index if not exists ss_punjab_scenarios_city_idx on public.ss_punjab_scenarios (city_code);
create index if not exists ss_punjab_scenarios_category_idx on public.ss_punjab_scenarios (category);
create index if not exists ss_punjab_map_points_scenario_idx on public.ss_punjab_map_points (scenario_id);

-- ---------------------------------------------------------------------------
-- 3. Hazard scenarios
-- ---------------------------------------------------------------------------

create table if not exists public.ss_hazards (
  id text primary key,
  city_code text not null,
  city_label text,
  category text not null,
  severity text not null,
  time_window text,
  latitude double precision not null check (latitude between 23 and 38),
  longitude double precision not null check (longitude between 60 and 78),
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_hazards_city_idx on public.ss_hazards (city_code);
create index if not exists ss_hazards_category_idx on public.ss_hazards (category);
create index if not exists ss_hazards_severity_idx on public.ss_hazards (severity);

comment on table public.ss_hazards is 'SYNTHETIC HAZARD DATA — not a real hazard, report, or incident. Version safety-punjab-2.0.0. Never use for safety scoring.';

-- ---------------------------------------------------------------------------
-- 4. Approximate corridors, synthetic hotspots, and reference places
-- ---------------------------------------------------------------------------

create table if not exists public.ss_corridors (
  id text primary key,
  code text not null unique,
  label text not null,
  road_label text,
  district_codes text[] not null default '{}',
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_corridors_code_idx on public.ss_corridors (code);

comment on table public.ss_corridors is 'SYNTHETIC CORRIDOR ANALYSIS — approximate public-reference road alignments for demo routing only. Not live routes or incident maps.';

create table if not exists public.ss_corridor_hotspots (
  id text primary key,
  corridor_code text not null,
  district_code text,
  category text not null,
  severity text not null,
  latitude double precision not null check (latitude between 23 and 38),
  longitude double precision not null check (longitude between 60 and 78),
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_corridor_hotspots_corridor_idx on public.ss_corridor_hotspots (corridor_code);
create index if not exists ss_corridor_hotspots_district_idx on public.ss_corridor_hotspots (district_code);

comment on table public.ss_corridor_hotspots is 'SYNTHETIC CORRIDOR HOTSPOTS — generated demo context, not real incidents or road safety ratings.';

create table if not exists public.ss_points_of_interest (
  id text primary key,
  name text not null,
  category text not null,
  city_code text not null,
  latitude double precision not null check (latitude between 23 and 38),
  longitude double precision not null check (longitude between 60 and 78),
  data_basis text not null default 'public_reference_landmark',
  safety_content text not null default 'none' check (safety_content = 'none'),
  aliases text[] not null default '{}',
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_points_of_interest_city_idx on public.ss_points_of_interest (city_code);
create index if not exists ss_points_of_interest_category_idx on public.ss_points_of_interest (category);

comment on table public.ss_points_of_interest is 'PUBLIC REFERENCE PLACES — name and approximate location only. No safety, crime, incident, or rating data. The synthetic flag marks demo-layer provenance, not a claim that the place is fictional.';

-- ---------------------------------------------------------------------------
-- 5. Exhibition records
-- ---------------------------------------------------------------------------

create table if not exists public.ss_exhibition (
  id text primary key,
  scenario_id text not null,
  workflow_group text not null,
  record_type text,
  status text,
  city_label text,
  related_ids text[] not null default '{}',
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_exhibition_workflow_idx on public.ss_exhibition (workflow_group);
create index if not exists ss_exhibition_scenario_idx on public.ss_exhibition (scenario_id);

comment on table public.ss_exhibition is 'SYNTHETIC EXHIBITION DATA — not a real person, event, facility, patrol, request, or location.';

-- ---------------------------------------------------------------------------
-- 6. Facilities
-- ---------------------------------------------------------------------------

create table if not exists public.ss_facilities (
  id text primary key,
  city_code text not null,
  category text not null,
  latitude double precision not null check (latitude between 23 and 38),
  longitude double precision not null check (longitude between 60 and 78),
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_facilities_city_idx on public.ss_facilities (city_code);
create index if not exists ss_facilities_category_idx on public.ss_facilities (category);

comment on table public.ss_facilities is 'SYNTHETIC FACILITIES — not real hospitals, police stations, pharmacies, or rescue stations. Phone values are null by design.';

-- ---------------------------------------------------------------------------
-- 7. Patrol units
-- ---------------------------------------------------------------------------

create table if not exists public.ss_patrol_units (
  id text primary key,
  call_sign text not null,
  city_code text not null,
  status text,
  officer_name text,
  vehicle text,
  vehicle_type text,
  shift text,
  corridor_code text,
  patrol_kind text,
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

create index if not exists ss_patrol_units_city_idx on public.ss_patrol_units (city_code);

comment on table public.ss_patrol_units is 'SYNTHETIC PATROL UNITS — not real officers, vehicles, or deployments.';

-- ---------------------------------------------------------------------------
-- 8. Notifications
-- ---------------------------------------------------------------------------

create table if not exists public.ss_notifications (
  id text primary key,
  kind text not null,
  created_at timestamptz,
  payload jsonb not null,
  synthetic boolean not null default true check (synthetic = true),
  dataset_version text not null,
  seeded_at timestamptz not null default now()
);

comment on table public.ss_notifications is 'SYNTHETIC NOTIFICATIONS — demo content only.';

-- ---------------------------------------------------------------------------
-- 9. Read-only grants + row level security
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
  tables text[] := array[
    'ss_meta',
    'ss_city_scenarios',
    'ss_city_map_points',
    'ss_punjab_scenarios',
    'ss_punjab_map_points',
    'ss_hazards',
    'ss_corridors',
    'ss_corridor_hotspots',
    'ss_exhibition',
    'ss_facilities',
    'ss_points_of_interest',
    'ss_patrol_units',
    'ss_notifications'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('drop policy if exists "synthetic_read_only" on public.%I', t);
    execute format(
      'create policy "synthetic_read_only" on public.%I for select to anon, authenticated using (synthetic = true)',
      t
    );
  end loop;
end $$;
