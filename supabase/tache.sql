-- Chaque nuit, s'il y a des photos inutiles : la fonction ou-je-l-ai-mis-menage les efface.
select cron.schedule('menage-ou-je-l-ai-mis', '40 3 * * *', $$ select net.http_post(
  url := 'https://hixtbrwowdwakgfgfudy.supabase.co/functions/v1/ou-je-l-ai-mis-menage',
  headers := jsonb_build_object('Content-Type','application/json','x-cle',(select decrypted_secret from vault.decrypted_secrets where name='rappels_cron')),
  body := '{}'::jsonb, timeout_milliseconds := 20000)
  where exists (select 1 from public.oj_photos_inutiles()) $$);
