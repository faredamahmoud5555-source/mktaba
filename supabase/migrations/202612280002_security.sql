-- Who may read and change what

create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.owners where user_id = (select auth.uid()));
$$;
revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to anon, authenticated, service_role;

do $$
declare t text;
begin
  foreach t in array array['owners','categories','books','featured_books',
    'store_settings','delivery_zones','orders','order_items','payment_receipts']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;

  -- Shop content: the owner manages it
  foreach t in array array['categories','books','featured_books','store_settings','delivery_zones']
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy owner_all on public.%I for all to authenticated
      using ((select public.is_owner())) with check ((select public.is_owner()))', t);
  end loop;
end $$;

create policy public_read on public.categories for select to anon, authenticated using (true);
create policy public_read on public.store_settings for select to anon, authenticated using (true);
create policy public_read on public.delivery_zones for select to anon, authenticated using (true);
create policy public_read on public.books for select to anon, authenticated using (is_published);
create policy public_read on public.featured_books for select to anon, authenticated
  using (exists (select 1 from public.books b where b.id = book_id and b.is_published));

-- Orders: no public access. Customers' orders are created by server code.
-- The owner can read them and change only status columns.
grant select on public.orders, public.order_items, public.payment_receipts to authenticated;
grant update (payment_status, order_status) on public.orders to authenticated;
grant update (verification_status, reviewed_at) on public.payment_receipts to authenticated;

create policy owner_read on public.orders for select to authenticated using ((select public.is_owner()));
create policy owner_update on public.orders for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_read on public.order_items for select to authenticated using ((select public.is_owner()));
create policy owner_read on public.payment_receipts for select to authenticated using ((select public.is_owner()));
create policy owner_update on public.payment_receipts for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
