-- LOCAL TESTING ONLY. Run after security_test.sql
\set ON_ERROR_STOP on
insert into delivery_zones values ('Test', 0);
do $$
declare o orders; b uuid := (select id from books limit 1);
begin
  o := create_order('{"name":"T","phone":"1","governorate":"Test","area":"A","address":"B"}',
    jsonb_build_array(jsonb_build_object('id', b, 'qty', 1)), 'r.png', '1', 1);
  assert o.total_amount = 1 and o.deposit_amount = 0.50;
  assert (select stock from books where id = b) = 0, 'stock not reserved';
  update orders set order_status = 'cancelled' where id = o.id;
  assert (select stock from books where id = b) = 1, 'stock not restored';
end $$;
\echo ORDER TESTS PASSED
