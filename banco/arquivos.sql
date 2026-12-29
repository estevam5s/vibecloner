-- Balde particular no Storage do Supabase. Mexe só no próprio balde.
begin;
insert into storage.buckets(id,name,public,file_size_limit) values('vibecloner','vibecloner',false,47185920) on conflict(id) do update set public=false, file_size_limit=47185920;
grant vibecloner_app to supabase_storage_admin;
grant usage on schema storage to vibecloner_app; grant select,insert,update,delete on storage.objects to vibecloner_app; grant select on storage.buckets to vibecloner_app;
drop policy if exists vibecloner_arquivos on storage.objects; create policy vibecloner_arquivos on storage.objects for all to vibecloner_app using (bucket_id='vibecloner') with check (bucket_id='vibecloner');
drop policy if exists vibecloner_balde on storage.buckets; create policy vibecloner_balde on storage.buckets for select to vibecloner_app using (id='vibecloner');
commit;
