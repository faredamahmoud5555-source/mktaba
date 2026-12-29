insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('book-covers','book-covers',true,4194304,array['image/jpeg','image/png','image/webp']),
 ('payment-receipts','payment-receipts',false,4194304,array['image/jpeg','image/png','image/webp']);
create policy owner_covers on storage.objects for all to authenticated
 using (bucket_id = 'book-covers' and public.is_owner())
 with check (bucket_id = 'book-covers' and public.is_owner());
create policy owner_receipts on storage.objects for select to authenticated
 using (bucket_id = 'payment-receipts' and public.is_owner());
