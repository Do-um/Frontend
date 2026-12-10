-- 활동신청: required 8-digit 학번 on every response, and admin-managed question templates that outlive the
-- 6-month application purge (e.g. 활동 연장 each semester).
begin;

-- 학번 is kept as entered (admin-only read, purged with the response after 1 year, see 20261210160000).
alter table public.activity_application_responses
  add column if not exists student_id varchar(8);

-- NOT VALID: enforced for every new or edited response; responses submitted before this migration keep NULL.
alter table public.activity_application_responses drop constraint if exists activity_application_responses_student_id_check;
alter table public.activity_application_responses
  add constraint activity_application_responses_student_id_check
  check (student_id is not null and student_id ~ '^20[0-9]{6}$') not valid;

create table if not exists public.activity_application_templates (
  id bigserial primary key,
  name varchar(100) not null unique check (char_length(btrim(name)) between 1 and 100),
  category varchar(50) not null default '' check (char_length(category) <= 50),
  description text not null default '',
  memo_guide text not null default '',
  questions jsonb not null default '[]'::jsonb check (public.is_valid_application_questions(questions)),
  updated_at timestamptz not null default now()
);

alter table public.activity_application_templates enable row level security;

revoke all on table public.activity_application_templates from anon, authenticated;
grant select, insert, update, delete on table public.activity_application_templates to authenticated;
grant usage on sequence public.activity_application_templates_id_seq to authenticated;

drop policy if exists "activity application templates admin" on public.activity_application_templates;
create policy "activity application templates admin"
on public.activity_application_templates
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Starter template; admins edit it from 신청 관리 (the 활동 options are placeholders to adjust).
insert into public.activity_application_templates (name, category, description, questions)
values (
  '활동 연장',
  '활동 연장',
  '다음 학기에도 두음 활동을 이어갈지 알려 주세요.',
  '[
    {"id": "q1", "type": "short", "label": "학과(부)", "required": true, "options": []},
    {"id": "q2", "type": "single", "label": "학년 (활동 당시 기준)", "required": true, "options": ["1학년", "2학년", "3학년", "4학년", "초과학기"]},
    {"id": "q3", "type": "short", "label": "전화번호", "required": true, "options": []},
    {"id": "q4", "type": "multi", "label": "활동", "required": true, "options": ["봉사활동", "스터디", "프로젝트"]},
    {"id": "q5", "type": "single", "label": "연장 여부", "required": true, "options": ["연장", "연장 안 함"]},
    {"id": "q6", "type": "long", "label": "하고 싶은 말", "required": false, "options": []}
  ]'::jsonb
)
on conflict (name) do nothing;

commit;
