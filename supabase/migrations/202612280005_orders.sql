create function public.create_order(c jsonb, items jsonb, receipt text, sender text, expected numeric)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare o public.orders; b public.books; i record; sub numeric := 0; fee numeric; pct numeric; total numeric; dep numeric;
begin
  select d.fee into fee from public.delivery_zones d where d.governorate = c->>'governorate';
  if fee is null then raise exception 'No delivery to this governorate'; end if;
  -- Lock the books so two customers cannot buy the last copy
  for i in select (x->>'id')::uuid id, sum((x->>'qty')::int) qty from jsonb_array_elements(items) x group by 1 order by 1 loop
    select * into b from public.books where id = i.id and is_published for update;
    if not found or i.qty < 1 or b.stock < i.qty then raise exception 'A book is no longer available in that quantity'; end if;
    sub := sub + b.price * i.qty;
  end loop;
  total := sub + fee;
  if total is distinct from expected then raise exception 'Prices changed, please reload the cart'; end if;
  select deposit_percentage into pct from public.store_settings;
  dep := round(total * pct / 100, 2);
  insert into public.orders (customer_name, customer_phone, governorate, area, full_address, notes, subtotal,
    delivery_fee, total_amount, deposit_percentage, deposit_amount, remaining_amount, payment_method, payment_status)
  values (c->>'name', c->>'phone', c->>'governorate', c->>'area', c->>'address', c->>'notes', sub,
    fee, total, pct, dep, total - dep, 'vodafone_cash', 'pending_verification') returning * into o;
  for i in select (x->>'id')::uuid id, sum((x->>'qty')::int) qty from jsonb_array_elements(items) x group by 1 loop
    select * into b from public.books where id = i.id;
    insert into public.order_items (order_id, book_id, category_id, book_title_snapshot, quantity, unit_price, subtotal)
    values (o.id, b.id, b.category_id, b.title, i.qty, b.price, b.price * i.qty);
    update public.books set stock = stock - i.qty where id = b.id;
  end loop;
  insert into public.payment_receipts (order_id, receipt_image_path, sender_phone) values (o.id, receipt, sender);
  return o;
end $$;
revoke all on function public.create_order from public, anon, authenticated;
grant execute on function public.create_order to service_role;

create function public.on_cancel() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.order_status = 'cancelled' then raise exception 'A cancelled order cannot be reopened'; end if;
  update public.books b set stock = b.stock + i.quantity from public.order_items i where i.order_id = new.id and i.book_id = b.id;
  return new;
end $$;
create trigger order_cancel before update of order_status on public.orders for each row
  when (old.order_status is distinct from new.order_status and 'cancelled' in (old.order_status, new.order_status))
  execute function public.on_cancel();
