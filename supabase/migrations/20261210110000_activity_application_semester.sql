-- 활동신청: free-text category (빙고, 챌린지 등 학기별 행사) and an explicit semester (YYYY-1 / YYYY-2).
begin;

alter table public.activity_applications drop constraint if exists activity_applications_category_check;
alter table public.activity_applications alter column category type varchar(50);

update public.activity_applications
set category = case category
  when 'MT' then 'MT'
  when 'CONTINUE' then '활동 연장'
  when 'GATHERING' then '개총·종총'
  when 'STAFF' then '운영진 모집'
  when 'VOLUNTEER' then '봉사활동'
  when 'ETC' then '기타'
  else category
end;

alter table public.activity_applications
add constraint activity_applications_category_check check (char_length(btrim(category)) between 1 and 50);

alter table public.activity_applications add column if not exists semester varchar(6);

-- Backfill from creation time (KST): Mar–Aug → 1학기, Sep–Dec → 2학기, Jan–Feb → 전년도 2학기.
update public.activity_applications
set semester = case
  when extract(month from created_at at time zone 'Asia/Seoul') between 3 and 8
    then to_char(created_at at time zone 'Asia/Seoul', 'YYYY') || '-1'
  when extract(month from created_at at time zone 'Asia/Seoul') >= 9
    then to_char(created_at at time zone 'Asia/Seoul', 'YYYY') || '-2'
  else (extract(year from created_at at time zone 'Asia/Seoul')::int - 1)::text || '-2'
end
where semester is null;

alter table public.activity_applications alter column semester set not null;

alter table public.activity_applications drop constraint if exists activity_applications_semester_check;
alter table public.activity_applications
add constraint activity_applications_semester_check check (semester ~ '^[0-9]{4}-[12]$');

create index if not exists idx_activity_applications_semester on public.activity_applications(semester desc);

commit;
