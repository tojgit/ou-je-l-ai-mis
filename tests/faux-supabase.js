// Imite ce que l'appli utilise de Supabase : connexion par code, table oj_comptes et photos. Aucun appel réel.
const url = 'https://hixtbrwowdwakgfgfudy.supabase.co', comptes = new Map(), entetes = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const uid = mail => '00000000-0000-4000-8000-' + require('crypto').createHash('sha1').update(mail).digest('hex').slice(0, 12);
const SB = module.exports = { url, coupes: new Set(), couper: (mail, oui) => SB.coupes[oui ? 'add' : 'delete'](uid(mail)), compte: mail => comptes.get(uid(mail)),
  async repondre(r, u) {
    const q = r.request(), rep = (status, json) => r.fulfill({ status, headers: entetes, ...(json === undefined ? {} : { json }) });
    if (q.method() === 'OPTIONS') return rep(200);
    const moi = JSON.parse(Buffer.from((q.headers().authorization || '').split('.')[1] || 'e30', 'base64url')).sub, c = comptes.get(moi), chemin = u.pathname;
    if (SB.coupes.has(moi)) return r.abort(); // une coupure par compte : les deux tailles d'écran tournent en même temps
    if (chemin === '/auth/v1/otp') return rep(200, {});
    if (chemin === '/auth/v1/verify') {
      const { email, token } = q.postDataJSON(); if (token !== '123456') return rep(403, { code: 'otp_expired', error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      const user = { id: uid(email), email, aud: 'authenticated' }; if (!comptes.has(user.id)) comptes.set(user.id, { photos: new Map() });
      const exp = Math.floor(Date.now() / 1000) + 3600; return rep(200, { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: user.id, exp })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user });
    }
    if (chemin === '/auth/v1/logout') return rep(204);
    if (!c) return rep(401, { message: 'JWT' });
    if (chemin === '/rest/v1/rpc/delete_my_account') { comptes.delete(moi); return rep(204); }
    if (chemin === '/rest/v1/oj_comptes') {
      if (q.method() === 'GET') return rep(200, c.donnees ? [{ version: c.version, donnees: c.donnees }] : []);
      const corps = q.postDataJSON();
      if (q.method() === 'POST') { if (c.donnees) return rep(409, { code: '23505' }); Object.assign(c, { version: 1, donnees: corps.donnees }); return rep(201, [{ version: 1 }]); }
      if (u.searchParams.get('version') !== 'eq.' + c.version) return rep(200, []); Object.assign(c, { version: corps.version, donnees: corps.donnees }); return rep(200, [{ version: c.version }]);
    }
    const m = chemin.match(/^\/storage\/v1\/object\/(?:authenticated\/)?(list\/)?ou-je-l-ai-mis(?:\/([^/]+)\/([0-9a-f]{40}))?$/);
    if (!m || (m[2] && m[2] !== moi)) return rep(400, { statusCode: '403', message: 'refusé' });
    if (m[1]) return rep(200, [...c.photos.keys()].map(name => ({ name })));
    if (q.method() === 'DELETE') { const l = q.postDataJSON().prefixes.map(x => x.split('/')[1]); l.forEach(x => c.photos.delete(x)); return rep(200, l.map(name => ({ name }))); }
    if (q.method() === 'POST') {
      // la photo arrive dans un formulaire : on garde les octets du fichier
      const d = q.postDataBuffer(), i = d.indexOf(Buffer.from([0xff, 0xd8])), f = d.lastIndexOf(Buffer.from([0xff, 0xd9])); c.photos.set(m[3], d.subarray(i, f + 2)); return rep(200, { Id: '1', Key: 'x' });
    }
    const p = c.photos.get(m[3]); return p ? r.fulfill({ headers: entetes, contentType: 'image/jpeg', body: p }) : rep(400, { statusCode: '404', message: 'Object not found' });
  } };
