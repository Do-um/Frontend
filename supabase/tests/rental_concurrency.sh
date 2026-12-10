#!/usr/bin/env bash
set -euo pipefail

tests_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
pg_bin="${POSTGRES_BIN:-$(dirname -- "$(command -v postgres)")}"
for program in postgres initdb pg_ctl psql; do
  if [[ ! -x "$pg_bin/$program" ]]; then
    echo 'Set POSTGRES_BIN to the PostgreSQL server bin directory.' >&2
    exit 1
  fi
done

test_dir="$(mktemp -d /tmp/doum-rental.XXXXXX)"
trap '"$pg_bin/pg_ctl" -D "$test_dir/data" -m immediate -w stop >/dev/null 2>&1 || true' EXIT
echo "Temporary cluster and test logs: $test_dir"
"$pg_bin/initdb" -D "$test_dir/data" --locale=C --encoding=UTF8 --auth=trust >/dev/null
"$pg_bin/pg_ctl" -D "$test_dir/data" -l "$test_dir/postgres.log" \
  -o "-c listen_addresses='' -c unix_socket_directories=$test_dir" -w start

psql=("$pg_bin/psql" -X -qAt -v ON_ERROR_STOP=1 -h "$test_dir" -p 5432 -U "$(id -un)" -d postgres)
# Keep the local cluster and every connection independent of deployment settings.
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS PGTARGETSESSIONATTRS PGAPPNAME
role_migration="$tests_dir/../migrations/20261208150000_restrict_initial_profile_role.sql"
# pg_cron exists only on Supabase, not in a plain Postgres test cluster; the purge function itself is still created.
cron_migration="$tests_dir/../migrations/20261210100100_schedule_activity_application_purge.sql"
# Apply every migration in deploy order; the role restriction runs after seeding existing accounts.
migration_args=(-f "$tests_dir/local_auth_fixture.sql")
for migration in "$tests_dir"/../migrations/*.sql; do
  [[ "$migration" -ef "$role_migration" || "$migration" -ef "$cron_migration" ]] || migration_args+=(-f "$migration")
done
"${psql[@]}" "${migration_args[@]}" >/dev/null

member_a='00000000-0000-4000-8000-000000000101'
member_b='00000000-0000-4000-8000-000000000102'
outsider='00000000-0000-4000-8000-000000000103'
new_user='00000000-0000-4000-8000-000000000104'
admin='00000000-0000-4000-8000-000000000105'
new_email='new-user@kookmin.ac.kr'
"${psql[@]}" <<SQL
insert into public.users (id, auth_user_id, email, name, role) values
  (101, '$member_a', 'member-a@example.test', 'Member A', 'DOUM_MEMBER'),
  (102, '$member_b', 'member-b@example.test', 'Member B', 'DOUM_MEMBER'),
  (103, '$outsider', 'outsider@example.test', 'Outsider', 'OUTSIDER'),
  (105, '$admin', 'admin@example.test', 'Admin', 'ADMIN');
insert into public.rental_items (id, name, total_quantity, available_quantity)
values (1, 'Test camera', 1, 1), (2, 'Test tripod', 2, 2);
SQL
"${psql[@]}" -f "$role_migration" >/dev/null

booking_date="$("${psql[@]}" -c "select to_char((now() at time zone 'Asia/Seoul')::date + 1, 'YYYY-MM-DD')")"

caller() {
  printf '%s' "set role authenticated; set request.jwt.claims = '{\"sub\":\"$1\",\"email\":\"${2:-}\"}';"
}

reserve() {
  printf '%s' "select * from public.create_rental($1, 1, $2, $2, '$3');"
}

expect_sqlstate() {
  local expected="$1" label="$2" statement="$3" log="$test_dir/$2.log"
  if "${psql[@]}" -v VERBOSITY=verbose -c "$statement" >"$log" 2>&1 ||
    ! grep -q "[[:space:]]$expected:" "$log"; then
    echo "Expected $label to fail with SQLSTATE $expected. See $log" >&2
    exit 1
  fi
}

new_caller="$(caller "$new_user" "$new_email")"
expect_sqlstate 42501 privileged_initial_role "$new_caller
  insert into public.users (auth_user_id, email, name, role)
  values ('$new_user', '$new_email', 'New User', 'DOUM_MEMBER');"
"${psql[@]}" -c "$new_caller
  insert into public.users (auth_user_id, email, name)
  values ('$new_user', '$new_email', 'New User');" >/dev/null
[[ "$("${psql[@]}" -c "select role from public.users where auth_user_id = '$new_user'")" == OUTSIDER ]]
expect_sqlstate P0001 self_promotion "$new_caller
  update public.users set role = 'DOUM_MEMBER' where auth_user_id = '$new_user';"
"${psql[@]}" -c "$(caller "$admin")
  update public.users set role = 'DOUM_MEMBER' where auth_user_id = '$new_user';" >/dev/null
[[ "$("${psql[@]}" -c "select role from public.users where auth_user_id = '$new_user'")" == DOUM_MEMBER ]]
echo 'PASS: New profiles start as outsiders; only the admin can grant membership.'

concurrent_date="date '$booking_date'"
request_a="$(reserve 1 "$concurrent_date" A)"
request_b="$(reserve 1 "$concurrent_date" B)"
expect_sqlstate 42501 direct_insert "$(caller "$member_a")
  insert into public.rentals (rental_item_id, user_id, quantity, start_date, end_date, purpose, status)
  values (1, '101', 1, $concurrent_date, $concurrent_date, 'Direct', 'RENTED');"
expect_sqlstate 42501 anonymous "set role anon; $request_a"
expect_sqlstate 28000 missing_session "set role authenticated; $request_a"
expect_sqlstate 42501 outsider "$(caller "$outsider") $request_a"
[[ "$("${psql[@]}" -c "select count(*) from public.rentals")" == 0 ]]
echo 'PASS: Direct insert blocked; anonymous, missing session, and outsider calls rejected.'

today="(statement_timestamp() at time zone 'Asia/Seoul')::date"
"${psql[@]}" -c "$(caller "$member_b") $(reserve 2 "$today" Today)" >/dev/null
[[ "$("${psql[@]}" -c "select i.available_quantity = 1 and r.user_id = '102'
  from public.rental_items i join public.rentals r on r.rental_item_id = i.id where i.id = 2")" == t ]]
echo 'PASS: Today’s rental belongs to the signed-in member and updates available quantity.'

today_rental="$("${psql[@]}" -c "select id from public.rentals where rental_item_id = 2")"
return_today="select status from public.return_rental($today_rental);"
expect_sqlstate 42501 direct_update "$(caller "$member_b")
  update public.rentals set end_date = end_date + 30 where id = $today_rental;"
expect_sqlstate 42501 other_member_return "$(caller "$member_a") $return_today"
expect_sqlstate 42501 outsider_return "$(caller "$outsider") $return_today"
"${psql[@]}" -c "$(caller "$member_b") $return_today" >/dev/null
[[ "$("${psql[@]}" -c "select r.status = 'RETURNED' and r.returned_at is not null and i.available_quantity = 2
  from public.rentals r join public.rental_items i on i.id = r.rental_item_id where r.id = $today_rental")" == t ]]
expect_sqlstate P2002 double_return "$(caller "$member_b") $return_today"
echo 'PASS: Only the owner returns through the RPC; direct updates are blocked and available quantity is restored.'

mkfifo "$test_dir/a.stdin"
PGAPPNAME=rental_test_a "${psql[@]}" < "$test_dir/a.stdin" > "$test_dir/a.log" 2>&1 &
a_pid=$!
exec 3>"$test_dir/a.stdin"
printf '%s\n' "begin isolation level read committed;" \
  "$(caller "$member_a")" "$request_a" >&3

wait_for() {
  local condition="$1" description="$2" attempt
  for ((attempt = 0; attempt < 100; attempt++)); do
    if [[ "$("${psql[@]}" -c "$condition")" == t ]]; then
      return
    fi
    sleep 0.05
  done
  echo "Timed out waiting for $description. Logs: $test_dir" >&2
  exit 1
}

wait_for "select exists (select 1 from pg_stat_activity where application_name = 'rental_test_a' and state = 'idle in transaction')" \
  "A to create its reservation and hold the lock"

PGAPPNAME=rental_test_b "${psql[@]}" -v VERBOSITY=verbose \
  -c "$(caller "$member_b") $request_b" \
  > "$test_dir/b.log" 2>&1 3>&- &
b_pid=$!
wait_for "select exists (
  select 1 from pg_stat_activity a, pg_stat_activity b
  where a.application_name = 'rental_test_a' and b.application_name = 'rental_test_b'
    and a.pid = any(pg_blocking_pids(b.pid))
)" "B to block on A's lock"

printf '%s\n' 'commit;' '\q' >&3
exec 3>&-
wait "$a_pid"
if wait "$b_pid"; then
  echo 'Expected B to fail after A committed.' >&2
  exit 1
fi
if ! grep -q '[[:space:]]P2001:' "$test_dir/b.log"; then
  echo "Expected B to report insufficient stock (SQLSTATE P2001). See $test_dir/b.log" >&2
  exit 1
fi
[[ "$("${psql[@]}" -c "select count(*) = 1 and min(user_id) = '101' and sum(quantity) = 1 from public.rentals where rental_item_id = 1")" == t ]]
echo 'PASS: B waited on A; A committed, B reported insufficient stock, exactly one reservation persisted.'

a_rental="$("${psql[@]}" -c "select id from public.rentals where rental_item_id = 1")"
"${psql[@]}" -c "$(caller "$admin") select status from public.return_rental($a_rental);" >/dev/null
[[ "$("${psql[@]}" -c "select status from public.rentals where id = $a_rental")" == RETURNED ]]
echo 'PASS: An admin can return another member’s rental.'
