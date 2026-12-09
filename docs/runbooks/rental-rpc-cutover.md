# 대여 신청 RPC 전환 절차

대상 브랜치: `feat/rental-rpc-cutover`

## 변경 요약

- 프론트 `createRental`: 브라우저에서 재고 확인 후 `rentals`에 직접 INSERT하던 방식을 `create_rental` RPC 호출로 바꾼다.
- RPC 트랜잭션: 물품 행 잠금 → 기간별 재고 확인 → 예약 저장 → 당일 가용 수량 갱신.
- DB 마이그레이션은 다음 세 개를 순서대로 적용한다.
  - `20261208113000_prepare_create_rental_rpc.sql`: RPC 생성. 실행 권한은 닫힌 상태로 만든다.
  - `20261209100000_grant_create_rental_rpc.sql`: 로그인 사용자에게 실행 권한을 연다(expand).
  - `20261209100100_revoke_direct_rental_insert.sql`: `rentals` 직접 INSERT를 막는다(contract).

## 주의

- `supabase db push`를 사용하지 않는다. SQL Editor에서 단계별로 실행하고 이력을 기록한다.
- 반납(`returnRental`)은 이번 범위가 아니다. 반납은 여전히 직접 UPDATE로 처리한다.

## 0. 사전 확인 (읽기 전용)

```sql
select
  to_regprocedure('public.create_rental(bigint,integer,date,date,text)') is not null as rpc_exists,
  has_table_privilege('authenticated', 'public.rentals', 'INSERT') as direct_insert_allowed,
  (select count(*) from public.rentals where status = 'RENTED') as active_rentals;
```

기대값은 `rpc_exists = false`, `direct_insert_allowed = true`다.

## 1. RPC 생성과 실행 권한 열기

1. SQL Editor에서 `20261208113000_prepare_create_rental_rpc.sql` 전체를 실행한다.
2. 이어서 아래를 실행한다.

```sql
begin;
grant execute on function public.create_rental(bigint, integer, date, date, text) to authenticated;
insert into supabase_migrations.schema_migrations (version, name, statements) values
  ('20261208113000', 'prepare_create_rental_rpc', array['create function public.create_rental (see repo migration)']),
  ('20261209100000', 'grant_create_rental_rpc', array['grant execute on function public.create_rental(bigint, integer, date, date, text) to authenticated']);
commit;
```

- 검증: `select has_function_privilege('authenticated', 'public.create_rental(bigint,integer,date,date,text)', 'EXECUTE');` 결과가 `true`다.
- 영향: 기존 프론트는 직접 INSERT를 계속 쓰므로 동작이 바뀌지 않는다.
- 롤백:

```sql
begin;
drop function if exists public.create_rental(bigint, integer, date, date, text);
delete from supabase_migrations.schema_migrations where version in ('20261208113000', '20261209100000');
commit;
```

## 2. 프론트 배포

- PR을 올려 CI를 통과시킨 뒤 `FE/dev`에 병합한다. Vercel이 운영에 배포한다.
- 검증:
  - 회원 계정으로 오늘 날짜에 대여를 신청하면 성공한다.
  - 해당 물품의 남은 수량이 1 줄어든다.
  - 재고보다 많은 수량을 신청하면 `선택한 기간의 대여 가능 수량이 부족합니다.`가 표시된다.
  - 신청한 대여를 반납할 수 있다.
- 롤백: Vercel에서 이전 배포로 되돌린다. 직접 INSERT가 아직 허용돼 있어 이전 코드도 동작한다.

## 3. 직접 INSERT 차단

```sql
begin;
drop policy if exists "rentals own insert" on public.rentals;
revoke insert on table public.rentals from authenticated;
insert into supabase_migrations.schema_migrations (version, name, statements) values
  ('20261209100100', 'revoke_direct_rental_insert', array['drop policy "rentals own insert"; revoke insert on public.rentals from authenticated']);
commit;
```

- 검증: `select has_table_privilege('authenticated', 'public.rentals', 'INSERT');` 결과가 `false`다. 대여 신청을 한 번 더 해서 성공하는지 확인한다.
- 롤백 (프론트를 이전 버전으로 되돌릴 때는 이 SQL을 먼저 실행한다):

```sql
begin;
grant insert on table public.rentals to authenticated;
create policy "rentals own insert"
on public.rentals
for insert
to authenticated
with check (
  public.is_rental_user()
  and user_id = public.current_public_user_id()::text
);
delete from supabase_migrations.schema_migrations where version = '20261209100100';
commit;
```

## 로컬 검증

```bash
POSTGRES_BIN=<postgres server bin dir> bash supabase/tests/rental_concurrency.sh
```
