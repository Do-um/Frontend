# 반납 RPC 전환 절차

대상 브랜치: `feat/return-rental-rpc`

## 변경 요약

- 프론트 `returnRental`: 브라우저에서 소유자 확인 후 `rentals`를 직접 UPDATE하던 방식을 `return_rental` RPC 호출로 바꾼다.
- RPC 트랜잭션: 물품 행 잠금 → 대여 행 잠금 → 본인(또는 관리자) 확인 → `RETURNED` 처리 → 당일 가용 수량 갱신.
- 해결하는 문제:
  - 회원이 본인 대여의 기간·수량을 직접 수정할 수 있던 `rentals own update` 정책
  - 회원이 반납할 때 `rental_items` 쓰기 권한이 없어 가용 수량 갱신이 무시되던 문제
- DB 마이그레이션:
  - `20261209120000_add_return_rental_rpc.sql`: RPC 생성과 실행 권한 부여(expand)
  - `20261209120100_revoke_direct_rental_update.sql`: `rentals` 직접 UPDATE 차단(contract)

## 1. RPC 생성과 실행 권한 부여

SQL Editor에서 `20261209120000_add_return_rental_rpc.sql`의 내용과 이력 기록을 한 트랜잭션으로 실행한다.

- 검증:

```sql
select
  has_function_privilege('authenticated', 'public.return_rental(bigint)', 'EXECUTE') as auth_exec,
  has_function_privilege('anon', 'public.return_rental(bigint)', 'EXECUTE') as anon_exec;
```

기대값은 `auth_exec = true`, `anon_exec = false`다.

- 롤백:

```sql
begin;
drop function if exists public.return_rental(bigint);
delete from supabase_migrations.schema_migrations where version = '20261209120000';
commit;
```

## 2. 프론트 배포

- PR을 `main`에 병합한다.
- 검증: 대여 신청 → 반납 → 가용 수량 복구. 가능하면 일반 회원 계정으로 확인한다.
- 롤백: Vercel에서 이전 배포로 되돌린다. 직접 UPDATE가 아직 허용돼 있어 이전 코드도 동작한다.

## 3. 직접 UPDATE 차단

```sql
begin;
drop policy if exists "rentals own update" on public.rentals;
revoke update on table public.rentals from authenticated;
insert into supabase_migrations.schema_migrations (version, name, statements) values
  ('20261209120100', 'revoke_direct_rental_update', array['drop policy "rentals own update"; revoke update on public.rentals from authenticated']);
commit;
```

- 검증: `select has_table_privilege('authenticated', 'public.rentals', 'UPDATE');` 결과가 `false`다. 신청과 반납을 다시 확인한다.
- 롤백 (프론트를 이전 버전으로 되돌릴 때는 이 SQL을 먼저 실행한다):

```sql
begin;
grant update on table public.rentals to authenticated;
create policy "rentals own update"
on public.rentals
for update
to authenticated
using (
  public.is_admin()
  or (public.is_rental_user() and user_id = public.current_public_user_id()::text)
)
with check (
  public.is_admin()
  or (public.is_rental_user() and user_id = public.current_public_user_id()::text)
);
delete from supabase_migrations.schema_migrations where version = '20261209120100';
commit;
```
