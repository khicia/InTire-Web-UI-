-- Apply in the Supabase SQL editor. Disable public sign-ups and provision only staff accounts.
-- account_tbl.password is deliberately unavailable to browser roles.

alter table public.role_tbl enable row level security;
alter table public.account_tbl enable row level security;
alter table public.defect_tbl enable row level security;
alter table public.inspection_tbl enable row level security;
alter table public.tiredefects_tbl enable row level security;
alter table public.notification_type_tbl enable row level security;
alter table public.notification_tbl enable row level security;

revoke all on public.role_tbl, public.account_tbl, public.defect_tbl,
    public.inspection_tbl, public.tiredefects_tbl, public.notification_type_tbl,
    public.notification_tbl from public, anon, authenticated;
revoke select (password) on public.account_tbl from public, anon, authenticated;

grant select on public.role_tbl, public.defect_tbl, public.inspection_tbl,
    public.tiredefects_tbl, public.notification_type_tbl, public.notification_tbl
    to authenticated;
grant insert, update, delete on public.defect_tbl, public.inspection_tbl,
    public.tiredefects_tbl to authenticated;
grant select (account_no, fname, mname, lname, mobile_no, email, role_code)
    on public.account_tbl to authenticated;

do $$
declare
    target record;
    sequence_name text;
begin
    for target in
        select * from (values
            ('defect_tbl', 'defect_code'),
            ('inspection_tbl', 'inspection_no'),
            ('tiredefects_tbl', 'id')
        ) as primary_keys(table_name, column_name)
    loop
        sequence_name := pg_get_serial_sequence(
            format('public.%I', target.table_name),
            target.column_name
        );
        if sequence_name is not null then
            execute format(
                'grant usage, select on sequence %s to authenticated',
                sequence_name::regclass
            );
        end if;
    end loop;
end;
$$;

create or replace function public.intire_has_account_profile()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.account_tbl as account
        where lower(account.email) = lower((select auth.jwt() ->> 'email'))
    );
$$;

revoke all on function public.intire_has_account_profile() from public, anon;
grant execute on function public.intire_has_account_profile() to authenticated;

drop policy if exists intire_roles_read on public.role_tbl;
create policy intire_roles_read on public.role_tbl
    for select to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile());
drop policy if exists intire_roles_guard on public.role_tbl;
create policy intire_roles_guard on public.role_tbl
    as restrictive for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());

drop policy if exists intire_account_profile_read on public.account_tbl;
create policy intire_account_profile_read on public.account_tbl
    for select to authenticated
    using (lower(email) = lower((select auth.jwt() ->> 'email')));
drop policy if exists intire_account_profile_guard on public.account_tbl;
create policy intire_account_profile_guard on public.account_tbl
    as restrictive for all to authenticated
    using (lower(email) = lower((select auth.jwt() ->> 'email')))
    with check (lower(email) = lower((select auth.jwt() ->> 'email')));

drop policy if exists intire_defects_staff on public.defect_tbl;
create policy intire_defects_staff on public.defect_tbl
    for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());
drop policy if exists intire_defects_guard on public.defect_tbl;
create policy intire_defects_guard on public.defect_tbl
    as restrictive for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());

drop policy if exists intire_inspections_staff on public.inspection_tbl;
create policy intire_inspections_staff on public.inspection_tbl
    for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());
drop policy if exists intire_inspections_guard on public.inspection_tbl;
create policy intire_inspections_guard on public.inspection_tbl
    as restrictive for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());

drop policy if exists intire_tiredefects_staff on public.tiredefects_tbl;
create policy intire_tiredefects_staff on public.tiredefects_tbl
    for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());
drop policy if exists intire_tiredefects_guard on public.tiredefects_tbl;
create policy intire_tiredefects_guard on public.tiredefects_tbl
    as restrictive for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());

drop policy if exists intire_notification_types_read on public.notification_type_tbl;
create policy intire_notification_types_read on public.notification_type_tbl
    for select to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile());
drop policy if exists intire_notification_types_guard on public.notification_type_tbl;
create policy intire_notification_types_guard on public.notification_type_tbl
    as restrictive for all to authenticated
    using (auth.uid() is not null and public.intire_has_account_profile())
    with check (auth.uid() is not null and public.intire_has_account_profile());

drop policy if exists intire_notifications_own_read on public.notification_tbl;
create policy intire_notifications_own_read on public.notification_tbl
    for select to authenticated
    using (
        auth.uid() is not null
        and account_no = (
            select account.account_no
            from public.account_tbl as account
            where lower(account.email) = lower((select auth.jwt() ->> 'email'))
            limit 1
        )
    );
drop policy if exists intire_notifications_own_guard on public.notification_tbl;
create policy intire_notifications_own_guard on public.notification_tbl
    as restrictive for all to authenticated
    using (
        auth.uid() is not null
        and account_no = (
            select account.account_no
            from public.account_tbl as account
            where lower(account.email) = lower((select auth.jwt() ->> 'email'))
            limit 1
        )
    )
    with check (
        auth.uid() is not null
        and account_no = (
            select account.account_no
            from public.account_tbl as account
            where lower(account.email) = lower((select auth.jwt() ->> 'email'))
            limit 1
        )
    );
