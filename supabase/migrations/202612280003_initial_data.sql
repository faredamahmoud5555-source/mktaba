insert into public.categories (name, name_ar, slug) values
  ('Literature', 'الأدب', 'literature'),
  ('Self Development', 'التنمية البشرية', 'self-development'),
  ('Action', 'الأكشن', 'action'),
  ('Fantasy', 'الفانتازيا', 'fantasy'),
  ('Horror', 'الرعب', 'horror'),
  ('Romance', 'الرومانسي', 'romance'),
  ('Religious', 'الديني', 'religious');

-- Unknown details stay empty (NULL); the owner completes them later
insert into public.books (title) values ('Never Let Him In');

insert into public.store_settings (whatsapp_number) values ('201278181138');
