# 신규 프로필 역할 제한 배포 절차

대상 브랜치: `feat/db-role-and-rental-rpc`

## 변경 요약

- 프론트: 프로필 생성 시 `role`을 보내지 않는다. `ADMIN_EMAILS`, `DOUM_MEMBER_EMAILS` 환경변수를 더 이상 읽지 않는다.
- DB 1단계 `20261208145000_default_profile_role_outsider.sql`: `users.role` 기본값을 `OUTSIDER`로 설정한다.
- DB 2단계 `20261208150000_restrict_initial_profile_role.sql`: 본인 프로필 생성 정책이 `OUTSIDER`만 허용한다.
- 기존 계정의 역할은 바꾸지 않는다.

## 주의

- `supabase db push`를 사용하지 않는다. 같은 브랜치의 대여 RPC 초안(`20261208113000`)과 운영에 기록되지 않은 마이그레이션이 함께 적용될 수 있다.
- 각 단계의 SQL 파일만 실행하고, 실행 후 `supabase migration repair --status applied <version>`으로 이력을 기록한다.

## 0. 사전 확인 (읽기 전용)

```sql
-- 현재 기본값 기록: 1단계 롤백에 사용
select column_default, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'users' and column_name = 'role';

-- 현재 정책 기록: 2단계 롤백 기준과 비교
select pg_get_expr(polwithcheck, polrelid)
from pg_policy
where polrelid = 'public.users'::regclass and polname = 'users self insert';

-- 로그인 가능한 관리자 존재 확인
select count(*) from public.users where role = 'ADMIN' and auth_user_id is not null;
```

- 관리자 수가 0이면 중단한다. 배포 후 역할을 부여할 수 있는 사람이 없어진다.
- 기존 관리자 계정으로 로그인해 `/admin/users`에서 역할을 변경할 수 있는지 확인한다.

## 1. DB 기본값 설정

- 실행: `20261208145000_default_profile_role_outsider.sql`
- 검증: 0단계의 첫 번째 쿼리 결과가 `'OUTSIDER'::character varying`이다.
- 영향: 기존 프론트는 `role`을 명시해서 보내므로 동작이 바뀌지 않는다.
- 롤백: 0단계에서 기록한 기본값으로 되돌린다. 기본값이 없었다면 `alter table public.users alter column role drop default;`

## 2. 프론트 배포

- 브랜치를 병합하고 Vercel 배포를 완료한다.
- 검증:
  - 기존 관리자가 로그인할 수 있다.
  - 신규 계정의 첫 로그인이 성공하고 역할이 `OUTSIDER`다.
  - 관리자가 `/admin/users`에서 회원 역할을 부여할 수 있다.
- 롤백: Vercel에서 이전 배포로 되돌린다. 이 시점에는 정책이 아직 그대로라서 이전 코드와 호환된다.
- 주의: 배포 후 `ADMIN_EMAILS`에 있던 신규 사용자는 자동으로 관리자가 되지 않는다. 운영진이 직접 역할을 부여한다.

## 3. DB 정책 제한

- 실행: `20261208150000_restrict_initial_profile_role.sql`
- 검증: 2단계의 신규 계정 검증을 다른 신규 계정으로 반복한다.
- 롤백: 이전 정책을 다시 만든다.

```sql
drop policy if exists "users self insert" on public.users;
create policy "users self insert"
on public.users
for insert
to authenticated
with check (
  public.current_auth_user_id() is not null
  and auth_user_id = public.current_auth_user_id()
  and lower(email) = public.current_user_email()
  and public.is_allowed_login_email()
);
```

- 롤백 순서: 프론트를 이전 버전으로 되돌려야 한다면 이 정책 롤백을 먼저 실행한다. 이전 코드는 `ADMIN`이나 `DOUM_MEMBER`를 보낼 수 있고, 제한된 정책은 이를 거절한다.

## 4. 정리

- Vercel 환경변수에서 `ADMIN_EMAILS`, `DOUM_MEMBER_EMAILS`를 삭제한다.

## 로컬 검증

```bash
POSTGRES_BIN=<postgres server bin dir> bash supabase/tests/rental_concurrency.sh
```
