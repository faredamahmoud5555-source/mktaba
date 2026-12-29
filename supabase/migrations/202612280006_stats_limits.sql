-- Sales = orders with an approved deposit that are not cancelled
create function public.store_stats() returns jsonb language sql stable set search_path = '' as $$
  with sold as (select id, total_amount from public.orders where payment_status = 'deposit_paid' and order_status <> 'cancelled'),
  lines as (select i.* from public.order_items i join sold s on s.id = i.order_id)
  select jsonb_build_object(
    'Total books', (select count(*) from public.books),
    'Published books', (select count(*) from public.books where is_published),
    'Total orders', (select count(*) from public.orders),
    'Pending payments', (select count(*) from public.orders where payment_status = 'pending_verification' and order_status <> 'cancelled'),
    'Confirmed orders', (select count(*) from public.orders where order_status in ('confirmed','preparing','shipped','delivered')),
    'Total sales (EGP)', (select coalesce(sum(total_amount), 0) from sold),
    'books', (select coalesce(jsonb_agg(t), '[]') from (select book_title_snapshot name, sum(quantity) qty from lines group by 1 order by 2 desc limit 5) t),
    'categories', (select coalesce(jsonb_agg(t), '[]') from (select c.name, sum(l.quantity) qty from lines l join public.categories c on c.id = l.category_id group by c.name order by 2 desc limit 5) t));
$$;
revoke all on function public.store_stats from public, anon;
grant execute on function public.store_stats to authenticated;

-- Basic spam brake. It does not replace a CAPTCHA.
create function public.limit_orders() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.orders where customer_phone = new.customer_phone
        and payment_status = 'pending_verification' and order_status <> 'cancelled') >= 3
     or (select count(*) from public.orders where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many orders awaiting review. Please contact the store.';
  end if;
  return new;
end $$;
create trigger order_limit before insert on public.orders for each row execute function public.limit_orders();
