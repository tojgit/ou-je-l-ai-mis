-- « Où je l'ai mis ? » 1.2 : compte facultatif. Projet Supabase partagé avec les autres applis du Tiroir.
-- Une ligne par compte : tous les objets dans donnees, sans les photos. version augmente à chaque écriture :
-- un appareil n'écrit que s'il est parti de la dernière version, sinon il relit et recommence.
create table public.oj_comptes (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  version integer not null default 1,
  donnees jsonb not null check (jsonb_typeof(donnees) = 'object' and octet_length(donnees::text) < 1000000),
  maj_le timestamptz not null default now()
);
alter table public.oj_comptes enable row level security;
revoke all on public.oj_comptes from anon, authenticated;
grant select, insert, update on public.oj_comptes to authenticated;
grant select on public.oj_comptes to service_role;
create policy "oj lecture" on public.oj_comptes for select to authenticated using ((select auth.uid()) = user_id);
create policy "oj ajout" on public.oj_comptes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "oj maj" on public.oj_comptes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Photos : un dossier par compte, un fichier par photo, nommé d'après son contenu. Privé.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ou-je-l-ai-mis', 'ou-je-l-ai-mis', false, 600000, array['image/jpeg', 'image/png', 'image/webp']);
-- 300 photos par compte : la place est commune à toutes les applis
create function public.oj_place() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 300 from storage.objects where bucket_id = 'ou-je-l-ai-mis' and name like auth.uid()::text || '/%' $$;
revoke all on function public.oj_place() from public, anon;
grant execute on function public.oj_place() to authenticated;
create policy "oj photos lecture" on storage.objects for select to authenticated
  using (bucket_id = 'ou-je-l-ai-mis' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "oj photos ajout" on storage.objects for insert to authenticated
  with check (bucket_id = 'ou-je-l-ai-mis' and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f]{40}$') and (select public.oj_place()));
create policy "oj photos suppression" on storage.objects for delete to authenticated
  using (bucket_id = 'ou-je-l-ai-mis' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Photos qui ne servent plus : objet supprimé, ou compte supprimé depuis une autre appli. Une journée de délai.
create function public.oj_photos_inutiles() returns setof text language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o where o.bucket_id = 'ou-je-l-ai-mis' and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.oj_comptes c where c.user_id::text = split_part(o.name, '/', 1)
      and position(split_part(o.name, '/', 2) in c.donnees::text) > 0) limit 1000 $$;
revoke all on function public.oj_photos_inutiles() from public, anon, authenticated;
grant execute on function public.oj_photos_inutiles() to service_role;
