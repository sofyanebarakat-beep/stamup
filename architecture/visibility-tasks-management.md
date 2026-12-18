# Visibilité & SEO · Gestion manuelle des tâches mensuelles

Architecture des données et règles de sécurité pour le module **Visibilité & SEO** (`Advanced SEO`, `GEO (IA)`, `AEO`, `Local SEO` + `Suivi des tâches`).

## Script SQL Supabase (Tables, Vues & RLS)

Exécutez ce script dans l’éditeur SQL de Supabase pour activer le stockage, l’isolation multi-commerces et le journal d’activité :

```sql
-- 1. Durée du programme & objectif mensuel (par commerce et par mois)
create table if not exists public.seo_monthly_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.butcher_profiles(id) on delete cascade,
  report_month date not null,
  monthly_objective text,
  program_duration_label text not null default 'Abonnement continu (mois par mois)',
  baseline_month date,
  notes text,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, report_month)
);

-- 2. Tâches mensuelles créées manuellement par le Super Admin
create table if not exists public.seo_monthly_tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.butcher_profiles(id) on delete cascade,
  report_month date not null,
  pillar text not null check (pillar in ('advanced_seo', 'geo', 'aeo', 'local_seo')),
  title text not null,
  description text,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  publication_status text not null default 'draft' check (publication_status in ('draft', 'published', 'archived')),
  start_date date,
  due_date date,
  assigned_to text,
  expected_objective text,
  target_url text,
  internal_notes text,
  client_notes text,
  attachments jsonb not null default '[]'::jsonb,
  before_metrics text,
  after_metrics text,
  achieved_result text,
  completed_at timestamptz,
  published_at timestamptz,
  archived_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists seo_monthly_tasks_lookup_idx
  on public.seo_monthly_tasks (client_id, report_month, publication_status, pillar);

-- 3. Journal d'activité administrateur (audit trail)
create table if not exists public.seo_task_activity_log (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.seo_monthly_tasks(id) on delete set null,
  client_id uuid not null references public.butcher_profiles(id) on delete cascade,
  actor_id uuid,
  actor_email text,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. RLS & Isolation par commerce
alter table public.seo_monthly_plans enable row level security;
alter table public.seo_monthly_tasks enable row level security;
alter table public.seo_task_activity_log enable row level security;

-- Plans: Super Admin gestion complète, client lecture seule de ses propres plans
drop policy if exists "Admin manage seo_monthly_plans" on public.seo_monthly_plans;
create policy "Admin manage seo_monthly_plans"
  on public.seo_monthly_plans
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "Client read own seo_monthly_plans" on public.seo_monthly_plans;
create policy "Client read own seo_monthly_plans"
  on public.seo_monthly_plans
  for select
  to authenticated
  using (client_id = auth.uid());

-- Tâches: uniquement les Super Admins peuvent créer, modifier, publier, archiver ou terminer
drop policy if exists "Admin manage seo_monthly_tasks" on public.seo_monthly_tasks;
create policy "Admin manage seo_monthly_tasks"
  on public.seo_monthly_tasks
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Vue sécurisée client : uniquement SES tâches publiées, SANS internal_notes
create or replace view public.seo_client_published_tasks as
select
  t.id,
  t.client_id,
  t.report_month,
  t.pillar,
  t.title,
  t.description,
  t.priority,
  t.status,
  t.publication_status,
  t.start_date,
  t.due_date,
  t.assigned_to,
  t.expected_objective,
  t.target_url,
  t.client_notes,
  t.attachments,
  t.before_metrics,
  t.after_metrics,
  t.achieved_result,
  t.completed_at,
  t.published_at,
  t.created_at,
  t.updated_at
from public.seo_monthly_tasks t
where t.publication_status = 'published'
  and t.client_id = auth.uid();

grant select on public.seo_client_published_tasks to authenticated;

-- Journal d'activité : Super Admin uniquement
drop policy if exists "Admin manage seo_task_activity_log" on public.seo_task_activity_log;
create policy "Admin manage seo_task_activity_log"
  on public.seo_task_activity_log
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());
```

## Notes clés
- **Aucune génération automatique :** aucune tâche n’est générée ni reportée automatiquement d’un mois à l’autre.
- **Aucune limite fixe :** l’équipe recommande ~6 tâches par pilier/mois mais peut créer autant de tâches que nécessaire.
- **Durée libre :** aucun plafond de 8 mois — le suivi continue mois par mois tant que le commerce est abonné.
- **Séparation performances / tâches :** les 4 onglets de performance (`Advanced SEO`, `GEO (IA)`, `AEO`, `Local SEO`) suivent les métriques et comparaisons historiques (`seo_geo_metrics`), tandis que l’onglet `Suivi des tâches` lit uniquement `seo_client_published_tasks`.
