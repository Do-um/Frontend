-- 활동신청 custom questions: each application carries its own question list, each response its answers.
-- Question types: single (one option), multi (any options), short (≤200 chars), long (≤2000 chars).
-- Answers are validated here, not only in the browser.
begin;

create or replace function public.is_valid_application_questions(p_questions jsonb)
returns boolean
language plpgsql
immutable
as $$
declare
  question jsonb;
  ids text[] := '{}';
begin
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) > 20 then
    return false;
  end if;

  for question in select value from jsonb_array_elements(p_questions) loop
    if jsonb_typeof(question) is distinct from 'object'
      or coalesce(question ->> 'id', '') !~ '^q[0-9]{1,3}$'
      or (question ->> 'id') = any(ids)
      or coalesce(question ->> 'type', '') not in ('single', 'multi', 'short', 'long')
      or char_length(btrim(coalesce(question ->> 'label', ''))) not between 1 and 200
      or jsonb_typeof(question -> 'required') is distinct from 'boolean'
      or jsonb_typeof(question -> 'options') is distinct from 'array' then
      return false;
    end if;

    if question ->> 'type' in ('single', 'multi') then
      if jsonb_array_length(question -> 'options') not between 1 and 50
        or exists (
          select 1 from jsonb_array_elements(question -> 'options') as option
          where jsonb_typeof(option) is distinct from 'string' or char_length(btrim(option #>> '{}')) not between 1 and 100
        )
        or (select count(distinct value) from jsonb_array_elements_text(question -> 'options')) <> jsonb_array_length(question -> 'options') then
        return false;
      end if;
    elsif jsonb_array_length(question -> 'options') <> 0 then
      return false;
    end if;

    ids := ids || (question ->> 'id');
  end loop;

  return true;
end;
$$;

alter table public.activity_applications
  add column if not exists questions jsonb not null default '[]'::jsonb;

alter table public.activity_applications drop constraint if exists activity_applications_questions_check;
alter table public.activity_applications
  add constraint activity_applications_questions_check check (public.is_valid_application_questions(questions));

-- Changing questions after answers exist would orphan those answers.
create or replace function public.lock_answered_application_questions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.questions is distinct from old.questions
    and exists (select 1 from public.activity_application_responses where application_id = old.id) then
    raise exception '응답이 있는 활동신청의 질문은 바꿀 수 없습니다.' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_lock_answered_application_questions on public.activity_applications;
create trigger trg_lock_answered_application_questions
before update on public.activity_applications
for each row execute function public.lock_answered_application_questions();

alter table public.activity_application_responses
  add column if not exists answers jsonb not null default '{}'::jsonb;

-- Runs after trg_touch_* (alphabetical), so application_id is already pinned on update.
create or replace function public.validate_activity_application_answers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  questions jsonb;
  question jsonb;
  answer jsonb;
begin
  if jsonb_typeof(new.answers) is distinct from 'object' then
    raise exception '답변 형식이 올바르지 않습니다.' using errcode = '22023';
  end if;

  -- 불참 carries no answers.
  if not new.attending then
    new.answers := '{}'::jsonb;
    return new;
  end if;

  select a.questions into questions from public.activity_applications as a where a.id = new.application_id;

  if exists (
    select 1 from jsonb_object_keys(new.answers) as key
    where not exists (select 1 from jsonb_array_elements(questions) as q where q ->> 'id' = key)
  ) then
    raise exception '없는 질문에 대한 답변이 있습니다.' using errcode = '22023';
  end if;

  for question in select value from jsonb_array_elements(questions) loop
    answer := new.answers -> (question ->> 'id');

    if answer is null or answer = '""'::jsonb or answer = '[]'::jsonb then
      if (question ->> 'required')::boolean then
        raise exception '필수 질문에 답해 주세요: %', question ->> 'label' using errcode = '22023';
      end if;
      continue;
    end if;

    if question ->> 'type' = 'single' then
      if jsonb_typeof(answer) is distinct from 'string' or not (question -> 'options') @> jsonb_build_array(answer) then
        raise exception '선택지에 없는 답변입니다: %', question ->> 'label' using errcode = '22023';
      end if;
    elsif question ->> 'type' = 'multi' then
      if jsonb_typeof(answer) is distinct from 'array'
        or exists (select 1 from jsonb_array_elements(answer) as item where jsonb_typeof(item) is distinct from 'string')
        or not (question -> 'options') @> answer then
        raise exception '선택지에 없는 답변입니다: %', question ->> 'label' using errcode = '22023';
      end if;
    elsif jsonb_typeof(answer) is distinct from 'string'
      or char_length(answer #>> '{}') > 2000
      or (question ->> 'type' = 'short' and char_length(answer #>> '{}') > 200) then
      raise exception '답변이 너무 깁니다: %', question ->> 'label' using errcode = '22023';
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_validate_activity_application_answers on public.activity_application_responses;
create trigger trg_validate_activity_application_answers
before insert or update on public.activity_application_responses
for each row execute function public.validate_activity_application_answers();

commit;
