// Efface les photos qui ne servent plus (voir oj_photos_inutiles). Appelée chaque nuit par pg_cron, avec l'en-tête
// x-cle = secret rappels_cron du vault, comme les rappels des autres applis.
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const config = await db.rpc("rappels_config");
  const cle = config.data?.find((l: { nom: string }) => l.nom === "rappels_cron")?.valeur;
  if (!cle || req.headers.get("x-cle") !== cle) return Response.json({ erreur: "interdit" }, { status: 401 });
  const { data, error } = await db.rpc("oj_photos_inutiles");
  if (error) return Response.json({ erreur: "lecture" }, { status: 500 });
  let n = 0;
  for (let i = 0; i < data.length; i += 100) {
    const r = await db.storage.from("ou-je-l-ai-mis").remove(data.slice(i, i + 100));
    if (r.error) return Response.json({ erreur: "suppression", n }, { status: 500 });
    n += r.data.length;
  }
  return Response.json({ n });
});
