// Essai complet de l'appli « Où je l'ai mis ? » dans Chromium.
// À lancer depuis la racine du dépôt : npm test (ou « node tests/essais.js rangement » pour un seul essai).
// Les adresses réelles sont imitées : les fichiers viennent du dépôt, rien ne sort sur le réseau.
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os');
const U = 'https://ou-je-l-ai-mis.tiroirdeshabitudes.com/', SITE = 'https://tiroirdeshabitudes.com', PHOTO = path.join(__dirname, 'images/photo.jpg');
const RACINE = path.join(__dirname, '..'), ANCIENNE = path.join(__dirname, 'ancienne-adresse'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const fichier = (r, base, nom) => { const f = path.join(base, nom.endsWith('/') ? nom + 'index.html' : nom); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); };
const CLE = 'ouJeLaiMis.v1', VUES = process.env.VUES;

async function essai(b, nom, taille, f, options = {}) {
  const c = await b.newContext({ viewport: taille, hasTouch: true, timezoneId: 'Europe/Paris', serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true, ...options });
  await c.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin + '/' === U) return fichier(r, RACINE, u.pathname);
    if (u.origin === SITE && u.pathname.startsWith('/ou-je-l-ai-mis/')) return fichier(r, ANCIENNE, u.pathname.slice(15));
    if (u.origin === SITE && u.pathname === '/carnet/articles.json') return r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } });
    return r.abort();
  });
  const p = await c.newPage(), erreurs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => erreurs.push(e.message));
  const o = {
    voir: async n => { if (VUES) { await p.waitForTimeout(350); await p.screenshot({ path: `${VUES}/${nom}-${taille.width}-${n}.png` }); } },
    ranger: async (objet, avant) => { await p.click('#bRange'); await p.fill('#quoi', objet); await p.keyboard.press('Enter'); if (avant) await avant(); if (await p.isDisabled('#bOk')) await p.click('#mini [data-p=salon]'); await p.click('#bOk'); },
    maison: async () => { await p.click('#retour'); await p.waitForTimeout(80); },
    code: async n => { for (const x of n) await p.click(`[data-touche="${x}"]`); },
    lu: () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), CLE),
    message: t => p.waitForFunction(t => document.querySelector('#mot.vue')?.textContent.includes(t), t),
  };
  try { await p.goto(U); await p.waitForSelector('#scene .piece'); await f(p, o, c); assert.deepEqual(erreurs, []); console.log('ok ', nom, taille.width); }
  catch (e) { process.exitCode = 1; console.log('NON', nom, taille.width, e.message.slice(0, 500), erreurs); if (VUES) await p.screenshot({ path: `${VUES}/echec-${nom}.png` }); }
  await c.close();
}

const ESSAIS = {
  async rangement(p, o) {
    assert.equal(await p.locator('#scene .piece.on').count(), 0);
    await o.ranger('Passeports', async () => { await p.fill('#fPrecis', 'Deuxième tiroir'); await p.setInputFiles('#f1', PHOTO); await p.click('#cp'); });
    await o.message("C'est rangé"); await o.maison();
    assert.equal(await p.locator('#scene .piece.on').count(), 1);
    await o.ranger('Moule à kouglof <b>x</b>'); await o.maison();
    await p.reload(); await p.click('#bCherche'); await p.fill('#q', 'pasport');
    assert.equal(await p.locator('#res .rang').count(), 1); assert.equal(await p.locator('#res img').count(), 1);
    await p.fill('#q', 'kouglof'); assert.equal(await p.locator('#res .rang b b').count(), 0);
    await p.fill('#q', 'zzzz'); assert.match(await p.textContent('#res'), /Rien à ce nom/);
    await p.fill('#q', 'passeports'); await p.click('#res .rang'); await p.click('[data-oter]'); await o.message('Supprimé'); await p.click('#mot button');
    await p.reload(); await p.click('#bCherche'); await p.waitForSelector('#res img');
    assert.equal((await o.lu()).objets.length, 2);
  },
  async menage(p, o) {
    const cles = () => p.evaluate(() => new Promise(ok => { const q = indexedDB.open('ou-je-l-ai-mis'); q.onsuccess = () => { const k = q.result.transaction('photos').objectStore('photos').getAllKeys(); k.onsuccess = () => ok(k.result.length); }; }));
    await o.ranger('Tente', () => p.setInputFiles('#f1', PHOTO)); await p.waitForTimeout(200); assert.equal(await cles(), 1); await p.click('[data-oter]'); await p.waitForTimeout(100); assert.equal(await cles(), 1);
    await p.reload(); await p.waitForTimeout(300); assert.equal(await cles(), 0); // photo d'un objet supprimé : effacée au démarrage suivant
  },
  async pret(p, o) {
    await o.ranger('Perceuse'); await p.click('[data-preter]'); await o.voir('pret'); await p.fill('#fQui', 'Karim'); await p.click('#bPret'); await o.message('Prêté à Karim');
    assert.match(await p.textContent('#sortis'), /Perceuse.*Karim/); await p.click('#sortis button'); await o.message('Remis à sa place'); assert.equal(await p.textContent('#sortis'), '');
  },
  async discrets(p, o) {
    await p.click('#bRange'); await p.click('[data-modele=Bijoux]'); await p.click('#plus summary'); await o.voir('options'); await p.click('[data-inter=secret]'); await p.click('#bOk');
    await o.voir('code'); await o.code('2580'); await p.waitForSelector('[data-oter]'); assert.equal((await o.lu()).code, '2580'); assert.equal((await o.lu()).objets[0].secret, true);
    await p.reload(); await p.click('#bCherche'); await p.fill('#q', 'bijoux'); assert.doesNotMatch(await p.textContent('#res'), /Bijoux/);
    await p.click('[data-devoile]'); await o.code('1111'); assert.equal(await p.locator('.points.faux').count(), 1); await o.code('2580'); await p.waitForSelector('#res .rang mark');
    await p.reload(); await p.click('#bCherche'); await p.click('[data-devoile]'); await p.click('[data-codeoublie]'); await o.message('efface'); await o.voir('oublie'); await p.click('#mot button');
    const s = await o.lu(); assert.equal(s.code, null); assert.equal(s.objets.length, 0);
  },
  async sauvegarde(p, o) {
    await o.ranger('Appareil photo', async () => { await p.setInputFiles('#f1', PHOTO); await p.click('#plus summary'); await p.fill('#fValeur', '640'); await p.setInputFiles('#f3', PHOTO); await p.waitForSelector('[data-sansfacture]'); }); await o.maison();
    await p.click('#bChez'); await p.click('[data-page=pInv]'); await o.voir('inventaire');
    let [d] = await Promise.all([p.waitForEvent('download'), p.click('#bTele')]); assert.match(fs.readFileSync(await d.path(), 'utf8'), /Appareil photo.*640.*oui/); await p.click('#pInv .ferme');
    await p.click('[data-page=pSauve]'); [d] = await Promise.all([p.waitForEvent('download'), p.click('#bSauve')]);
    const f = path.join(os.tmpdir(), d.suggestedFilename()); await d.saveAs(f); const lu = JSON.parse(fs.readFileSync(f)); assert.match(lu.donnees.objets[0].photo, /^data:image/);
    await p.click('#pSauve .ferme'); await p.click('[data-raz]'); await o.voir('effacer'); await p.click('#mot button'); await o.message('Tout est effacé'); assert.equal((await o.lu()).objets.length, 0);
    await p.click('[data-page=pSauve]'); await p.setInputFiles('#f4', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await o.message("n'est pas une sauvegarde");
    await p.setInputFiles('#f4', f); await o.message('1 objet repris'); await p.waitForTimeout(300); await p.reload(); await p.click('#bCherche'); await p.waitForSelector('#res img');
    // un fichier trafiqué ne doit rien exécuter ni bloquer l'appli
    const mal = '"><img src=x onerror=window.PIRATE=1>'; lu.donnees.objets = [{ ...lu.donnees.objets[0], photo: 'data:image/png;base64,AA' + mal, illu: '__proto__', nom: mal }, { id: mal, nom: 'a', piece: 'salon' }, { id: 'z1', nom: 'b', piece: 'constructor' }, null];
    lu.donnees.mode = mal; lu.donnees.perso = [[mal, mal, 'salon']]; lu.donnees.cartons = [{ id: 'c1', n: mal, piece: 'salon' }];
    await p.click('#pCherche .ferme'); await p.click('#bChez'); await p.click('[data-page=pSauve]'); await p.setInputFiles('#f4', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(lu)) }); await o.message('1 objet repris');
    await p.reload(); await p.click('#bCherche'); await p.waitForSelector('#res .rang'); await p.click('#pCherche .ferme'); await p.click('#bRange'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => window.PIRATE), undefined);
  },
  async cartons(p, o) {
    await o.ranger('Tente'); await o.maison(); await p.click('#bChez'); await p.click('[data-page=pCartons]'); await p.click('[data-carton=""]'); await p.click('[data-arrivee=garage]'); await p.click('[data-dedans]'); await o.voir('carton'); await p.click('#bCarton'); await o.message('Carton 1 fermé'); await o.voir('cartons');
    await p.click('[data-deballe]'); await o.message('déballé'); assert.equal((await o.lu()).objets[0].piece, 'garage');
  },
  async ailleurs(p, o) {
    await p.click('[data-cote="1"]'); await o.voir('scene'); await p.click('#scene [data-p=voiture]'); await p.click('[data-ici]'); await p.click('[data-modele="Affaires de plage"]'); await p.click('#bOk'); await p.waitForSelector('[data-prend]'); await p.click('[data-prend]'); await o.message('Pense à le remettre');
    assert.equal((await o.lu()).objets[0].piece, 'voiture');
  },
  async retour(p, o) {
    await p.click('#bChez'); await p.click('[data-page=pInst]'); await p.waitForTimeout(60); await p.goBack(); await p.waitForTimeout(150); assert.equal(await p.locator('#pChez.vue').count(), 1);
    await p.goBack(); await p.waitForTimeout(150); assert.equal(await p.locator('.page.vue').count(), 0); assert.equal(await p.evaluate(() => !!history.state?.dedans), false);
    await p.click('#bChez'); await p.waitForTimeout(60); await p.click('#pChez .ferme'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => !!history.state?.dedans), false); // Retour quitte alors l'appli
    await p.goto(U + '?installer'); await p.waitForSelector('#pInst.vue');
  },
  async voix(p, o) {
    await o.ranger('Rallonge'); await o.maison(); await p.click('#bMicro'); await o.message('envoie ta voix'); await o.voir('accord'); await p.click('#mot button'); await p.waitForSelector('[data-prend]'); assert.match(await p.textContent('#feuille h2'), /Rallonge/);
  },
  async abimee(p, o) {
    for (const v of ['{', 'null', '{"objets":3}', '[]']) { await p.evaluate(([k, v]) => localStorage.setItem(k, v), [CLE, v]); await p.reload(); await p.waitForSelector('#scene .piece'); }
  },
  async articles(p, o) {
    await p.click('#bCherche'); await p.fill('#q', 'zzzz'); assert.equal(await p.locator('.feuillet').count(), 0);
    await p.route('**/carnet/articles.json', r => r.fulfill({ json: [{ slug: 'retrouver-objet-perdu-maison', titre: 'Retrouver un objet perdu' }], headers: { 'access-control-allow-origin': '*' } })); await p.reload(); await p.waitForTimeout(150); await p.click('#bCherche'); await p.fill('#q', 'zzzz'); await o.voir('feuillet');
    assert.match(await p.getAttribute('.feuillet a', 'href'), /carnet\/retrouver-objet-perdu-maison\/$/); await p.click('[data-masque]'); await p.reload(); await p.click('#bCherche'); await p.fill('#q', 'zzzz'); assert.equal(await p.locator('.feuillet').count(), 0);
  },
  async transfert(p, o) {
    // objets laissés à l'ancienne adresse, dont une photo dans IndexedDB
    await p.goto(SITE + '/ou-je-l-ai-mis/semer.html'); const photo = 'data:image/jpeg;base64,' + fs.readFileSync(PHOTO).toString('base64');
    await p.evaluate(([k, ph]) => new Promise(ok => {
      localStorage.setItem(k, JSON.stringify({ v: 3, objets: [{ id: 'o1', nom: 'Passeports', piece: 'bureau', precis: 'Tiroir', illu: 'passeport', photo: 1, date: 1e12 }, { id: 'o2', nom: 'Bijoux', piece: 'chambre', illu: 'bijou', secret: true, date: 1e12 }], pieces: ['bureau', 'chambre', 'box'], perso: [], cartons: [], amis: [], masques: [], mode: 'sombre', code: '1357' }));
      const q = indexedDB.open('ou-je-l-ai-mis', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos'); q.onsuccess = () => { const t = q.result.transaction('photos', 'readwrite'); t.objectStore('photos').put(ph, 'o1.photo'); t.oncomplete = () => { q.result.close(); ok(); }; };
    }), [CLE, photo]);
    // l'ancienne adresse renvoie vers la nouvelle, qui reprend tout
    await p.goto(SITE + '/ou-je-l-ai-mis/?installer'); await p.waitForURL(U + '**'); await o.message('Tes 2 objets ont suivi'); await p.waitForTimeout(400);
    let s = await o.lu(); assert.equal(s.objets.length, 2); assert.equal(s.code, '1357'); assert.equal(s.mode, 'sombre'); assert.ok(s.pieces.includes('box'));
    await p.goto(U); await p.click('#bCherche'); await p.waitForSelector('#res img'); await p.click('#pCherche .ferme');
    // l'ancienne copie est effacée ; un objet ajouté après coup là-bas rejoint les autres sans doublon
    await p.goto(SITE + '/ou-je-l-ai-mis/semer.html'); assert.equal(await p.evaluate(k => localStorage.getItem(k), CLE), null);
    await p.evaluate(k => localStorage.setItem(k, JSON.stringify({ objets: [{ id: 'o1', nom: 'Vieux', piece: 'bureau' }, { id: 'o3', nom: 'Tente', piece: 'cave' }], pieces: ['cave'] })), CLE);
    await p.goto(U); await o.message('Ton objet a suivi'); s = await o.lu(); assert.deepEqual(s.objets.map(x => x.nom).sort(), ['Bijoux', 'Passeports', 'Tente']);
    // une autre page ne peut rien lire
    await p.goto(SITE + '/ou-je-l-ai-mis/semer.html'); await p.evaluate(k => localStorage.setItem(k, '{"objets":[],"pieces":[]}'), CLE);
    assert.equal(await p.evaluate(() => new Promise(ok => { const f = document.createElement('iframe'); f.src = 'transfert.html'; addEventListener('message', e => ok(e.data)); f.onload = () => { f.contentWindow.postMessage({ type: 'donne' }, '*'); setTimeout(() => ok('rien'), 500); }; document.body.append(f); })), 'rien');
  },
  async largeur(p) { for (const b of ['#bChez', '#bRange', '#bCherche']) { await p.click(b); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.page.vue .corps')].every(e => e.scrollWidth <= e.clientWidth))); await p.click('.page.vue .ferme'); } },
};

(async () => {
  const b = await chromium.launch(), T = [{ width: 360, height: 600 }, { width: 390, height: 844 }], choix = process.argv[2];
  const fausseVoix = c => c.addInitScript(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onresult({ results: [Object.assign([{ transcript: 'où est la rallonge' }], { isFinal: true })] }), 100); } abort() {} }; });
  const L = Object.entries(ESSAIS).filter(([n]) => !choix || n === choix);
  await Promise.all(T.map(async t => { for (const [n, f] of L) await essai(b, n, t, n === 'voix' ? async (p, o, c) => { await fausseVoix(c); await p.reload(); await p.waitForSelector('#scene .piece'); await f(p, o); } : f); }));
  if (!choix || choix === 'horsligne') await essai(b, 'horsligne', T[1], async (p, o, c) => {
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500); await o.ranger('Tente');
    await c.setOffline(true); await p.reload(); await p.waitForSelector('#scene .piece.on'); assert.ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('700 17px Gabarito'))));
  }, { serviceWorkers: 'allow' });
  await b.close();
})();
