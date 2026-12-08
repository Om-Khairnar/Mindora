-- ============================================================
-- Mindora Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- Organizations (clinics/practices)
-- ============================================================
create table organizations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  settings jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- ============================================================
-- Profiles (extends auth.users)
-- ============================================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references organizations(id) on delete set null,
  role text not null check (role in ('admin','clinician','supervisor','viewer')) default 'clinician',
  display_name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-create profile on sign up (organization created by API)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  display_name text := new.raw_user_meta_data->>'display_name';
begin
  -- Create profile WITHOUT organization (API will create org and update profile)
  insert into public.profiles (id, display_name, role)
  values (new.id, display_name, 'clinician');

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- Scales (admin-managed, versioned)
-- ============================================================
create table scales (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  version int not null default 1,
  definition jsonb not null,
  locale text default 'en-HK',
  is_active boolean default true,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- ============================================================
-- Assessments (immutable once finalized)
-- ============================================================
create table assessments (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  clinician_id uuid not null references profiles(id) on delete restrict,
  scale_id uuid not null references scales(id) on delete restrict,
  case_name text,
  case_id text,
  assessment_date date not null default current_date,
  responses jsonb not null default '[]'::jsonb,
  suggestions jsonb,
  clinician_note text,
  homeopathy_history jsonb,
  analysis jsonb,
  analysis_reviewed boolean default false,
  status text not null check (status in ('draft','finalized','amended')) default 'draft',
  report_id text,
  created_at timestamptz default now(),
  finalized_at timestamptz,
  updated_at timestamptz default now()
);

-- Indexes for common queries
create index assessments_org_clinician_idx on assessments (organization_id, clinician_id);
create index assessments_status_idx on assessments (status);
create index assessments_date_idx on assessments (assessment_date desc);

-- ============================================================
-- Audit Logs (append-only)
-- ============================================================
create table audit_logs (
  id bigserial primary key,
  assessment_id uuid references assessments(id) on delete set null,
  user_id uuid references profiles(id) on delete set null,
  action text not null,
  field_path text,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz default now()
);

create index audit_logs_assessment_idx on audit_logs (assessment_id);
create index audit_logs_user_idx on audit_logs (user_id);

-- ============================================================
-- Row Level Security
-- ============================================================

-- Organizations: users see their own org
alter table organizations enable row level security;

create policy "org_members_read" on organizations
  for select using (
    id = (select organization_id from profiles where id = auth.uid())
  );

create policy "org_admins_write" on organizations
  for all using (
    exists (
      select 1 from profiles
      where id = auth.uid() and organization_id = organizations.id and role = 'admin'
    )
  );

-- Profiles: users see own profile + org members (admins/supervisors)
alter table profiles enable row level security;

create policy "own_profile" on profiles
  for select using (id = auth.uid());

create policy "org_members_read_profiles" on profiles
  for select using (
    organization_id = (select organization_id from profiles where id = auth.uid())
  );

create policy "self_update" on profiles
  for update using (id = auth.uid());

-- Scales: authenticated users read active scales
alter table scales enable row level security;

create policy "active_scales_read" on scales
  for select using (is_active = true);

create policy "admin_scales_write" on scales
  for all using (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Assessments: org isolation + role-based access
alter table assessments enable row level security;

-- Clinicians: own assessments
create policy "clinician_own_assessments" on assessments
  for all using (
    clinician_id = auth.uid()
    and organization_id = (select organization_id from profiles where id = auth.uid())
  );

-- Supervisors: all assessments in org
create policy "supervisor_org_assessments" on assessments
  for select using (
    exists (
      select 1 from profiles
      where id = auth.uid()
      and organization_id = assessments.organization_id
      and role in ('admin','supervisor')
    )
  );

-- Admins: all assessments in org (full CRUD)
create policy "admin_org_assessments" on assessments
  for all using (
    exists (
      select 1 from profiles
      where id = auth.uid()
      and organization_id = assessments.organization_id
      and role = 'admin'
    )
  );

-- Audit logs: org isolation
alter table audit_logs enable row level security;

create policy "audit_org_isolation" on audit_logs
  for select using (
    exists (
      select 1 from assessments a
      join profiles p on p.id = auth.uid()
      where a.id = audit_logs.assessment_id
      and a.organization_id = p.organization_id
    )
  );

-- ============================================================
-- Updated At Trigger
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger assessments_updated_at
  before update on assessments
  for each row execute procedure public.set_updated_at();

create trigger profiles_updated_at
  before update on profiles
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- Seed Default Scales (PHQ-9, GAD-7, DASS-21, WHO-5)
-- ============================================================
insert into scales (code, version, definition, locale, is_active) values
(
  'phq9', 1,
  '{
    "id": "phq9",
    "name": "PHQ-9",
    "fullName": "Patient Health Questionnaire-9",
    "recall": "Over the past two weeks, how often has each problem bothered the client?",
    "selfRecall": "Over the past two weeks, how often have you been bothered by the following problem?",
    "options": [
      {"value": 0, "label": "Not at all", "short": "0 None"},
      {"value": 1, "label": "Several days", "short": "1 Several"},
      {"value": 2, "label": "More than half the days", "short": "2 Most days"},
      {"value": 3, "label": "Nearly every day", "short": "3 Daily"}
    ],
    "items": [
      {"text": "Little interest or pleasure in doing things"},
      {"text": "Feeling down, depressed, or hopeless"},
      {"text": "Trouble falling or staying asleep, or sleeping too much"},
      {"text": "Feeling tired or having little energy"},
      {"text": "Poor appetite or overeating"},
      {"text": "Feeling bad about yourself — or that you are a failure or have let yourself or your family down"},
      {"text": "Trouble concentrating on things, such as reading the newspaper or watching television"},
      {"text": "Moving or speaking so slowly that other people could have noticed — or the opposite, being so fidgety or restless that you have been moving around a lot more than usual"},
      {"text": "Thoughts that you would be better off dead, or of hurting yourself in some way"}
    ],
    "multiplier": 1,
    "max": 27,
    "bands": [
      {"min": 0, "max": 4, "label": "Minimal", "tone": "minimal"},
      {"min": 5, "max": 9, "label": "Mild", "tone": "mild"},
      {"min": 10, "max": 14, "label": "Moderate", "tone": "moderate"},
      {"min": 15, "max": 19, "label": "Moderately severe", "tone": "high"},
      {"min": 20, "max": 27, "label": "Severe", "tone": "severe"}
    ],
    "rules": [
      "Each item is scored 0–3. The total is the sum of all nine items (range 0–27).",
      "Item 9 is a single suicide-risk screening item; any non-zero answer requires further risk assessment by a qualified professional."
    ],
    "reference": "https://www.hiv.uw.edu/page/mental-health-screening/phq-9",
    "citation": "Kroenke, K., Spitzer, R. L., & Williams, J. B. W. (2001). The PHQ-9: Validity of a brief depression severity measure. Journal of General Internal Medicine, 16(9), 606–613.",
    "critical": {"index": 8, "title": "Item 9 needs follow-up", "message": "With any non-zero answer, suicide risk should be further assessed by a qualified professional. Do not rely on the total score alone."},
    "sampleNote": "Over the past two weeks, the client reports little interest in daily activities nearly every day. Low mood and feeling down on four to five days a week. Trouble falling asleep occasionally. Often feels tired and low on energy. Poor appetite on several days. Does not feel like a failure or that they have let the family down. Concentration is reduced nearly every day, affecting reading. No slowed movement or speech, and no restlessness. Denies any thoughts of self-harm or of being better off dead."
  }'::jsonb,
  'en-HK', true
),
(
  'gad7', 1,
  '{
    "id": "gad7",
    "name": "GAD-7",
    "fullName": "Generalized Anxiety Disorder-7",
    "recall": "Over the past two weeks, how often has each problem bothered the client?",
    "selfRecall": "Over the past two weeks, how often have you been bothered by the following problem?",
    "options": [
      {"value": 0, "label": "Not at all", "short": "0 None"},
      {"value": 1, "label": "Several days", "short": "1 Several"},
      {"value": 2, "label": "More than half the days", "short": "2 Most days"},
      {"value": 3, "label": "Nearly every day", "short": "3 Daily"}
    ],
    "items": [
      {"text": "Feeling nervous, anxious, or on edge"},
      {"text": "Not being able to stop or control worrying"},
      {"text": "Worrying too much about different things"},
      {"text": "Trouble relaxing"},
      {"text": "Being so restless that it is hard to sit still"},
      {"text": "Becoming easily annoyed or irritable"},
      {"text": "Feeling afraid, as if something awful might happen"}
    ],
    "multiplier": 1,
    "max": 21,
    "bands": [
      {"min": 0, "max": 4, "label": "Minimal", "tone": "minimal"},
      {"min": 5, "max": 9, "label": "Mild", "tone": "mild"},
      {"min": 10, "max": 14, "label": "Moderate", "tone": "moderate"},
      {"min": 15, "max": 21, "label": "Severe", "tone": "severe"}
    ],
    "rules": [
      "Each item is scored 0–3. The total is the sum of all seven items (range 0–21).",
      "A total of 10 or above is the recommended threshold for further evaluation."
    ],
    "reference": "https://www.hiv.uw.edu/page/mental-health-screening/gad-7",
    "citation": "Spitzer, R. L., Kroenke, K., Williams, J. B. W., & Löwe, B. (2006). A brief measure for assessing generalized anxiety disorder: The GAD-7. Archives of Internal Medicine, 166(10), 1092–1097.",
    "sampleNote": "The client says that over the past two weeks they often feel nervous and anxious. Unable to control worrying nearly every day. Worries too much about different things on four to five days a week. Trouble relaxing occasionally. No restlessness. Easily annoyed and irritable on several days. Denies feeling afraid that something awful might happen."
  }'::jsonb,
  'en-HK', true
),
(
  'dass21', 1,
  '{
    "id": "dass21",
    "name": "DASS-21",
    "fullName": "Depression Anxiety Stress Scales-21",
    "recall": "Over the past week, how much did each statement apply to the client?",
    "selfRecall": "Over the past week, how much did this statement apply to you?",
    "options": [
      {"value": 0, "label": "Did not apply to me", "short": "0 None"},
      {"value": 1, "label": "Sometimes applied", "short": "1 Sometimes"},
      {"value": 2, "label": "Often applied", "short": "2 Often"},
      {"value": 3, "label": "Applied most of the time", "short": "3 Always"}
    ],
    "items": [
      {"text": "I found it hard to wind down", "subscale": "stress"},
      {"text": "I was aware of dryness of my mouth", "subscale": "anxiety"},
      {"text": "I could not seem to experience any positive feeling at all", "subscale": "depression"},
      {"text": "I experienced breathing difficulty (for example, rapid breathing, breathlessness without physical exertion)", "subscale": "anxiety"},
      {"text": "I found it difficult to work up the initiative to do things", "subscale": "depression"},
      {"text": "I tended to over-react to situations", "subscale": "stress"},
      {"text": "I experienced trembling (for example, in the hands)", "subscale": "anxiety"},
      {"text": "I felt I was using a lot of nervous energy", "subscale": "stress"},
      {"text": "I was worried about situations in which I might panic and make a fool of myself", "subscale": "anxiety"},
      {"text": "I felt I had nothing to look forward to", "subscale": "depression"},
      {"text": "I found myself getting agitated", "subscale": "stress"},
      {"text": "I found it difficult to relax", "subscale": "stress"},
      {"text": "I felt down-hearted and blue", "subscale": "depression"},
      {"text": "I was intolerant of anything that kept me from getting on with what I was doing", "subscale": "stress"},
      {"text": "I felt I was close to panic", "subscale": "anxiety"},
      {"text": "I was unable to become enthusiastic about anything", "subscale": "depression"},
      {"text": "I felt I was not worth much as a person", "subscale": "depression"},
      {"text": "I felt I was easily irritated or wound up", "subscale": "stress"},
      {"text": "I was aware of the action of my heart in the absence of physical exertion (for example, raised heart rate)", "subscale": "anxiety"},
      {"text": "I felt scared without any good reason", "subscale": "anxiety"},
      {"text": "I felt that life was meaningless", "subscale": "depression"}
    ],
    "multiplier": 2,
    "max": 126,
    "bands": [],
    "subscales": [
      {"id": "depression", "name": "Depression", "items": [3, 5, 10, 13, 16, 17, 21], "bands": [{"min": 0, "max": 9, "label": "Normal", "tone": "minimal"}, {"min": 10, "max": 13, "label": "Mild", "tone": "mild"}, {"min": 14, "max": 20, "label": "Moderate", "tone": "moderate"}, {"min": 21, "max": 27, "label": "Severe", "tone": "high"}, {"min": 28, "max": 42, "label": "Extremely severe", "tone": "severe"}]},
      {"id": "anxiety", "name": "Anxiety", "items": [2, 4, 7, 9, 15, 19, 20], "bands": [{"min": 0, "max": 7, "label": "Normal", "tone": "minimal"}, {"min": 8, "max": 9, "label": "Mild", "tone": "mild"}, {"min": 10, "max": 14, "label": "Moderate", "tone": "moderate"}, {"min": 15, "max": 19, "label": "Severe", "tone": "high"}, {"min": 20, "max": 42, "label": "Extremely severe", "tone": "severe"}]},
      {"id": "stress", "name": "Stress", "items": [1, 6, 8, 11, 12, 14, 18], "bands": [{"min": 0, "max": 14, "label": "Normal", "tone": "minimal"}, {"min": 15, "max": 18, "label": "Mild", "tone": "mild"}, {"min": 19, "max": 25, "label": "Moderate", "tone": "moderate"}, {"min": 26, "max": 33, "label": "Severe", "tone": "high"}, {"min": 34, "max": 42, "label": "Extremely severe", "tone": "severe"}]}
    ],
    "rules": [
      "Each item is scored 0–3. Items are summed within three subscales of seven items each.",
      "Each subscale raw sum (0–21) is multiplied by 2 to match the DASS-42 (range 0–42).",
      "Depression: items 3, 5, 10, 13, 16, 17, 21. Anxiety: items 2, 4, 7, 9, 15, 19, 20. Stress: items 1, 6, 8, 11, 12, 14, 18.",
      "The total (0–126) is the sum of the three doubled subscales. The provisional level reflects the highest subscale band."
    ],
    "reference": "https://www2.psy.unsw.edu.au/dass/",
    "citation": "Lovibond, S. H., & Lovibond, P. F. (1995). Manual for the Depression Anxiety Stress Scales (2nd ed.). Sydney: Psychology Foundation.",
    "sampleNote": "Over the past week, the client found it hard to wind down most of the time. Dry mouth sometimes applied. Could not experience any positive feeling, all the time. Sometimes noticed rapid breathing and breathlessness. Found it difficult to find the initiative to do things, often. Tended to over-react to small things sometimes. Trembling in the hands sometimes. Always felt they were using a lot of nervous energy. Being close to panic did not apply. Worried sometimes about situations where they might make a fool of themselves. Often felt there was nothing to look forward to. Got agitated most of the time. Found it difficult to relax, often. Often felt down-hearted and blue. Sometimes intolerant of anything that kept them from getting on with things. Often unable to become enthusiastic about anything. Denies feeling not worth much as a person. Sometimes easily irritated. Sometimes aware of a raised heart rate. Denies feeling scared without reason. Sometimes felt that life was meaningless."
  }'::jsonb,
  'en-HK', true
),
(
  'who5', 1,
  '{
    "id": "who5",
    "name": "WHO-5",
    "fullName": "WHO-5 Well-Being Index",
    "recall": "Over the past two weeks, how well does each statement describe the client?",
    "selfRecall": "Over the past two weeks, how well does this statement describe you?",
    "options": [
      {"value": 0, "label": "At no time", "short": "0 Never"},
      {"value": 1, "label": "Some of the time", "short": "1 Sometimes"},
      {"value": 2, "label": "Less than half the time", "short": "2 <Half"},
      {"value": 3, "label": "More than half the time", "short": "3 >Half"},
      {"value": 4, "label": "Most of the time", "short": "4 Mostly"},
      {"value": 5, "label": "All of the time", "short": "5 Always"}
    ],
    "items": [
      {"text": "I have felt cheerful and in good spirits"},
      {"text": "I have felt calm and relaxed"},
      {"text": "I have felt active and vigorous"},
      {"text": "I woke up feeling fresh and rested"},
      {"text": "My daily life has been filled with things that interest me"}
    ],
    "multiplier": 4,
    "max": 100,
    "higherIsBetter": true,
    "bands": [
      {"min": 0, "max": 50, "label": "Needs attention", "tone": "high"},
      {"min": 51, "max": 75, "label": "Moderate", "tone": "mild"},
      {"min": 76, "max": 100, "label": "Good", "tone": "minimal"}
    ],
    "rules": [
      "Each item is scored 0–5. The raw sum (0–25) is multiplied by 4 to give a percentage score (0–100).",
      "Higher scores indicate better well-being. A score of 50 or below warrants further assessment."
    ],
    "reference": "https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01",
    "citation": "World Health Organization. (2024). The World Health Organization-Five Well-Being Index (WHO-5). Geneva: WHO. WHO/UCN/MSD/MHE/2024.01.",
    "sampleNote": "Over the past two weeks, the client has at no time felt cheerful or in good spirits. Felt calm and relaxed most of the time. Felt active and vigorous some of the time. Woke up feeling fresh and rested less than half the time. Daily life has been filled with things of interest some of the time."
  }'::jsonb,
  'en-HK', true
)
on conflict (code) do nothing;

-- ============================================================
-- Create a default organization for the first user
-- ============================================================
-- This will be created automatically when the first user signs up
-- via a database trigger or application logic