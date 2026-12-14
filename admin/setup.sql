-- Executar no SQL Editor do projeto exclusivo Jeferson Boats.
begin;
create table public.jb_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.jb_admins enable row level security;
revoke all on public.jb_admins from anon, authenticated;
grant select on public.jb_admins to authenticated;
create policy jb_admin_self on public.jb_admins for select to authenticated using (user_id=(select auth.uid()));
create table public.jb_content (id integer primary key check(id=1), payload jsonb check(payload is null or jsonb_typeof(payload)='object'), revision integer not null default 0, updated_at timestamptz not null default now());
insert into public.jb_content(id) values(1);
alter table public.jb_content enable row level security;
revoke all on public.jb_content from anon, authenticated;
grant select on public.jb_content to anon, authenticated;
grant update(payload,revision,updated_at) on public.jb_content to authenticated;
create policy jb_content_read on public.jb_content for select to anon, authenticated using(true);
create policy jb_content_admin_update on public.jb_content for update to authenticated
using(exists(select 1 from public.jb_admins where user_id=(select auth.uid())))
with check(exists(select 1 from public.jb_admins where user_id=(select auth.uid())));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('jb-media','jb-media',true,8388608,array['image/jpeg','image/png','image/webp']);
create policy jb_media_admin_upload on storage.objects for insert to authenticated with check(bucket_id='jb-media' and exists(select 1 from public.jb_admins where user_id=(select auth.uid())));
-- Não concedemos DELETE: remover uma foto do site não apaga seu arquivo imediatamente.
commit;
-- Após criar o usuário em Authentication > Users, autorize seu UUID:
-- insert into public.jb_admins(user_id) values ('UUID_DO_USUARIO');
