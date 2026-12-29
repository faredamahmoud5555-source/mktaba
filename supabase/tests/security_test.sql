-- LOCAL TESTING ONLY. Each block raises an error if a rule is broken.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),
                              ('00000000-0000-0000-0000-000000000002');
insert into public.owners (user_id) values ('00000000-0000-0000-0000-000000000001');
insert into public.orders (customer_name, customer_phone, governorate, area, full_address,
  subtotal, delivery_fee, total_amount, deposit_percentage, deposit_amount, remaining_amount, payment_method)
  values ('Test','0100','Test','Test','Test', 800,0,800,50,400,400,'vodafone_cash');

create function public.must_fail(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'blocked: %', sqlerrm; return; end;
  raise exception 'NOT BLOCKED: %', q;
end $$;

select must_fail($q$update books set is_published = true$q$);
select must_fail($q$insert into featured_books select 4, id from books$q$);
select must_fail($q$insert into owners values ('00000000-0000-0000-0000-000000000002')$q$);
select must_fail($q$update orders set deposit_amount = 1$q$);

set role anon;
do $$ begin assert (select count(*) from books) = 0, 'draft visible'; end $$;
select must_fail('select * from orders');
select must_fail('select * from payment_receipts');
select must_fail($q$insert into books (title) values ('x')$q$);
reset role;

-- A signed-in user who is not the owner
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ begin
  assert (select count(*) from orders) = 0, 'stranger sees orders';
  assert (select count(*) from books) = 0, 'stranger sees drafts';
end $$;
select must_fail($q$insert into books (title) values ('x')$q$);

set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin
  assert (select count(*) from orders) = 1;
  assert (select count(*) from books) = 1;
end $$;
update books set author = 'TEST ONLY', price = 1, stock = 1, is_published = true,
  category_id = (select id from categories where slug = 'horror');
update orders set order_status = 'confirmed';
select must_fail('update orders set total_amount = 1');
reset role;

set role anon;
do $$ begin assert (select count(*) from books) = 1, 'published book hidden'; end $$;
reset role;
\echo ALL TESTS PASSED
