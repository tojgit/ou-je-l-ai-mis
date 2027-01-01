// Essai complet de l'appli « Où je l'ai mis ? » dans Chromium.
// À lancer depuis la racine du dépôt : npm test (ou « node tests/essais.js rangement » pour un seul essai).
// Les adresses réelles sont imitées : les fichiers viennent du dépôt, rien ne sort sur le réseau.
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os');
const U = 'https://ou-je-l-ai-mis.tiroirdeshabitudes.com/', SITE = 'https://tiroirdeshabitudes.com', PHOTO = path.join(__dirname, 'images/photo.jpg');
const RACINE = path.join(__dirname, '..'), ANCIENNE = path.join(__dirname, 'ancienne-adresse'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const fichier = (r, base, nom) => { const f = path.join(base, nom.endsWith('/') ? nom + 'index.html' : nom); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); };
const CLE = 'ouJeLaiMis.v1', VUES = process.env.VUES;

const SB = require('./faux-supabase.js');

async function essai(b, nom, taille, f, options = {}) {
  const c = await b.newContext({ viewport: taille, hasTouch: true, timezoneId: 'Europe/Paris', serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true, ...options });
  await c.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin + '/' === U) return fichier(r, RACINE, u.pathname);
    if (u.origin === SITE && u.pathname.startsWith('/ou-je-l-ai-mis/')) return fichier(r, ANCIENNE, u.pathname.slice(15));
    if (u.origin === SB.url) return SB.repondre(r, u);
    if (u.origin === SITE && u.pathname === '/carnet/articles.json') return r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } });
    return r.abort();
  });
  if (nom !== 'tuto') await c.addInitScript(k => { try { localStorage[k] ??= '["tour","fiche","chez"]'; } catch {} }, CLE + '.tuto'); // le tour guidé a son propre essai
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

essai.autre = async (c, f) => {
  const b = c.browser(), code = process.exitCode; await essai(b, 'compte, 2e appareil', c.pages()[0].viewportSize(), f); if (process.exitCode && !code) throw new Error('2e appareil');
};

const ESSAIS = {
  async zoom(p) { // en entrant dans une pièce, chaque lueur va dans un seul sens et aucune opacité n'est animée en CSS dans la maison (trop de couches : les pièces clignotaient)
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    for (const q of ['#scene [data-p=salon]', '#retour']) {
      const r = await p.evaluate(q => new Promise(fin => {
        const scene = document.querySelector('#scene'), l = [...scene.querySelectorAll('.nuit,.cone,.halo,.plaque')], h = l.map(() => []); let anims = 0, images = 0;
        document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true })); const t0 = performance.now();
        requestAnimationFrame(function pas(t) {
          l.forEach((e, i) => h[i].push(+getComputedStyle(e).opacity)); images++; if (scene.classList.contains('bouge')) anims = Math.max(anims, scene.getAnimations({ subtree: true }).filter(a => a.transitionProperty !== 'fill').length);
          if (t - t0 < 1100) return requestAnimationFrame(pas);
          fin({ anims, images, fini: !scene.classList.contains('bouge'), change: h.filter(x => Math.abs(x[0] - x.at(-1)) > .1).length, sautent: h.filter(x => x.some((v, i) => i && v - x[i - 1] > .002) && x.some((v, i) => i && x[i - 1] - v > .002)).length });
        });
      }), q);
      assert(r.images > 5 && r.change > 3, JSON.stringify(r)); assert.deepEqual([r.sautent, r.anims, r.fini], [0, 0, true], q + ' ' + JSON.stringify(r));
    }
  },
  async ecran(p, o) { // appli installée sur Android : la place visible fait une barre d'état de moins que 100vh, rien ne doit passer dessous
    await p.addStyleTag({ content: 'html{height:calc(100% - 47px)!important}' }); const bas = p.viewportSize().height - 47;
    const dedans = async q => { const b = await p.locator(q).first().boundingBox(); assert(b && b.y >= 0 && b.y + b.height <= bas + .5, `${q} dépasse : ${JSON.stringify(b)}, visible ${bas}`); };
    await p.waitForTimeout(200); await dedans('#tel'); await dedans('#bCherche'); await dedans('#bRange'); await o.voir('maison');
    await p.click('#bRange'); await p.fill('#quoi', 'Tente'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await dedans('#bOk');
  },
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
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oj-')), d.suggestedFilename()); // un dossier par essai : les deux tailles tournent ensemble
    await d.saveAs(f); const lu = JSON.parse(fs.readFileSync(f)); assert.match(lu.donnees.objets[0].photo, /^data:image/);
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
  async chez(p, o) {
    // la maison vue de dehors : une fenêtre s'allume avec le premier objet, le nom et la façade se retiennent
    await p.click('#bChez'); assert.equal(await p.locator('.devant .fen.on').count(), 0); await o.voir('vide'); await p.click('#chez .dedans [data-amenage]'); await p.fill('#fMaison', 'Chez <b>Zoé</b>'); assert.equal(await p.textContent('#nomMaison'), 'Chez <b>Zoé</b>');
    await p.click('[data-facade=ocre]'); assert.equal(await p.getAttribute('[data-facade=ocre]', 'aria-pressed'), 'true'); await o.voir('panneau'); await p.click('.amenage .plein'); assert.equal(await p.locator('.amenage').count(), 0); await p.click('#pChez > .ferme');
    await o.ranger('Tente'); await o.maison(); await p.reload(); await p.click('#bChez'); assert.equal(await p.textContent('#nomMaison'), 'Chez <b>Zoé</b>'); assert.equal((await o.lu()).facade, 'ocre'); assert.equal(await p.locator('.devant .fen.on').count(), 1);
    // une pièce s'ajoute avec sa fenêtre ; une pièce occupée se visite au lieu de disparaître
    await p.click('[data-piece=enfant]'); assert.equal(await p.locator('.devant [data-f=enfant]').count(), 1); assert.match(await p.textContent('#pChez'), /Ajouter une pièce/); await p.click('[data-piece=enfant]'); await p.click('[data-otelieu]'); await o.message('est retirée'); assert.equal(await p.locator('.devant [data-f=enfant]').count(), 0);
    const k = (await o.lu()).objets[0].piece; await p.click(`[data-piece=${k}]`); await p.click('[data-otelieu]'); await o.message('y est rangé'); await p.click('#mot button'); await p.waitForSelector('#feuille.vue .rang'); assert.equal(await p.locator('.page.vue').count(), 0); assert.ok((await o.lu()).pieces.includes(k));
  },
  async maisons(p, o, c) {
    // un déménagement : deux maisons à la fois, chacune ses pièces, et des lieux ailleurs créés à la main
    const fermer = async () => { while (await p.locator('.page.vue').count()) await p.click('.page.vue .ferme'); }, chez = async () => { if (!await p.isVisible('#chez')) await p.click('#bChez'); };
    await o.ranger('Tente'); await o.maison(); const k = (await o.lu()).objets[0].piece;
    await chez(); await p.click('[data-creer=maison]'); await p.click('#bLieu'); await o.message('Donne-lui un nom'); await p.fill('#fLieu', 'L\'<b>appart</b>'); await p.click('[data-teinte=lavande]'); assert.equal(await p.inputValue('#fLieu'), 'L\'<b>appart</b>'); await o.voir('creer'); await p.click('#bLieu'); await o.message('est ajouté');
    let e = await o.lu(); const m = e.maisons[0].id; assert.equal(e.maisons[0].facade, 'lavande'); assert.equal(e.vue, m); assert.ok(e.pieces.includes('salon@' + m)); assert.equal(await p.textContent('#nomMaison'), 'L\'<b>appart</b>'); assert.equal(await p.locator('.devant .fen.on').count(), 0); await o.voir('chez');
    // retirer une pièce ici ne touche pas l'autre maison
    await p.click(`[data-piece="grenier@${m}"]`); await p.click('[data-otelieu]'); e = await o.lu(); assert.ok(e.pieces.includes('grenier') && !e.pieces.includes('grenier@' + m));
    // un ami
    await p.click('[data-creer=lieu]'); await p.fill('#fLieu', 'Chez Léa'); await p.click('[data-type=vacances]'); await o.voir('lieu'); await p.click('#bLieu'); await fermer(); const l = (await o.lu()).lieux[0].id;
    await p.click('[data-cote="1"]'); await o.voir('ailleurs'); await p.click(`#scene [data-p="parents@${l}"]`); await p.click('[data-ici]'); await p.click('[data-modele="Valises"]'); await p.click('#bOk'); await p.waitForSelector('[data-prend]'); assert.match(await p.textContent('#feuille'), /Chez Léa/); await o.maison();
    // changer son dessin ne perd pas ce qui y est
    await chez(); await p.click(`[data-piece="parents@${l}"]`); await p.click('[data-type=autre]'); await p.click('#bLieu'); assert.equal((await o.lu()).objets[1].piece, 'box@' + l);
    await p.click(`[data-piece="box@${l}"]`); await p.click('[data-otelieu]'); await o.message('y est rangé'); await fermer();
    // ranger dans l'une, puis l'autre
    await p.click('[data-cote="0"][data-chez=""]'); assert.equal((await o.lu()).vue, ''); await o.ranger('Perceuse', async () => { await p.click(`[data-logis="${m}"]`); await p.click(`#mini [data-p="cuisine@${m}"]`); await o.voir('ranger'); }); await p.waitForSelector('[data-prend]');
    e = await o.lu(); assert.equal(e.objets[2].piece, 'cuisine@' + m); assert.equal(e.vue, m); assert.match(await p.textContent('#feuille'), /Cuisine, L'<b>appart<\/b>/); await o.maison(); await o.voir('scene');
    // un carton part vers la nouvelle maison
    await chez(); await p.click('[data-page=pCartons]'); await p.click('[data-carton=""]'); await p.click(`[data-arrivee="salon@${m}"]`); await p.click(`[data-dedans="${e.objets[0].id}"]`); await o.voir('carton'); await p.click('#bCarton'); await p.click('[data-deballe]'); await o.message('déballé'); assert.equal((await o.lu()).objets[0].piece, 'salon@' + m);
    // tout revient au rechargement
    await p.reload(); await p.waitForSelector('#scene .piece'); assert.equal((await o.lu()).objets.length, 3);
    // la nouvelle maison n'est pas vide : elle reste. L'ancienne l'est : elle part, et l'autre prend sa place.
    await chez(); await p.click('.devant [data-amenage]'); await p.click('[data-quitter]'); await o.message('encore dans'); await p.click('.amenage .plein');
    await p.click('[data-logement=""]'); await p.click('.devant [data-amenage]'); await p.click('[data-quitter]'); await o.message('est supprimée'); await p.click('#mot button'); assert.equal((await o.lu()).maisons.length, 1);
    if (!await p.isVisible('[data-quitter]')) await p.click('.devant [data-amenage]'); await p.click('[data-quitter]'); await o.message('est supprimée');
    e = await o.lu(); assert.equal(e.maisons.length, 0); assert.equal(e.nom, 'L\'<b>appart</b>'); assert.equal(e.facade, 'lavande'); assert.deepEqual(e.objets.map(x => x.piece), ['salon', 'box@' + l, 'cuisine']); assert.ok(!e.pieces.includes('grenier'));
    assert.ok(k);
  },
  async pieces(p, o, c) {
    // autant de pièces qu'on veut : nom, dessin, couleur, étage, place
    const fermer = async () => { while (await p.locator('.page.vue').count()) await p.click('.page.vue .ferme'); }, chez = async () => { if (!await p.isVisible('#chez')) await p.click('#bChez'); };
    const libre = (s, v) => p.locator(s).evaluate((x, v) => { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }, v);
    await chez(); await p.click('[data-creer=salle]'); await p.click('#bLieu'); await o.message('Donne-lui un nom'); await p.fill('#fLieu', 'Zoé <i>&'); await p.click('[data-genre=jeux]'); await p.click('[data-etage="5"]'); await libre('[data-libre=mur]', '#d98fa8'); assert.equal(await p.inputValue('#fLieu'), 'Zoé <i>&'); await o.voir('salle'); await p.click('#bLieu'); await o.message('est ajouté');
    let e = await o.lu(), x = e.salles[0], k = 'salon@' + x.id; assert.deepEqual([x.nom, x.g, x.e, x.c], ['Zoé <i>&', 'jeux', 5, '#d98fa8']); assert.ok(e.pieces.includes(k));
    await fermer(); assert.match(await p.textContent(`#scene [data-p="${k}"]`), /Zoé <i>&/);
    await p.click(`#scene [data-p="${k}"]`); await p.click('[data-ici]'); await p.click('[data-modele="Valises"]'); await p.click('#bOk'); await p.waitForSelector('[data-prend]'); assert.match(await p.textContent('#feuille'), /Zoé <i>&/); await o.maison();
    // la redessiner garde ce qui y est, la retirer est refusé
    await chez(); await p.click(`[data-piece="${k}"]`); await p.click('[data-genre=atelier]'); await p.click('[data-etage="0"]'); await p.click('#bLieu'); k = 'garage@' + x.id; e = await o.lu(); assert.equal(e.objets[0].piece, k); assert.equal(e.salles[0].e, 0);
    await p.click(`[data-piece="${k}"]`); await p.click('[data-otelieu]'); await o.message('y est rangé'); await p.click('.page.vue .ferme');
    // une pièce de base se renomme, se colore, se déplace, et retrouve son nom d'origine
    await p.click('[data-piece=salon]'); await p.fill('#fLieu', 'Séjour'); await p.click('[data-mur="#8a9f68"]'); await p.click('[data-decale="1"]'); assert.equal(await p.inputValue('#fLieu'), 'Séjour'); await p.click('#bLieu'); await fermer();
    e = await o.lu(); x = e.retouches.find(q => q.id === 'salon'); assert.deepEqual([x.nom, x.c, x.r], ['Séjour', '#8a9f68', 1]);
    const ou = q => p.locator(`#scene [data-p=${q}]`).evaluate(n => n.getBBox().x); assert.ok(await ou('salon') > await ou('cuisine')); assert.match(await p.textContent('#scene [data-p=salon]'), /Séjour/);
    // neuf pièces au même étage : personne ne dépasse, tout le monde s'allume
    await chez(); for (let i = 0; i < 6; i++) { await p.click('[data-creer=salle]'); await p.fill('#fLieu', 'Chambre ' + i); await p.click('#bLieu'); } assert.ok(await p.locator('.devant .fen').count() >= 5); await fermer(); assert.equal(await p.locator('#scene .piece').count(), (await o.lu()).pieces.length); await o.voir('scene');
    // couleurs au choix
    await chez(); if (!await p.isVisible('[data-libre=toit]')) await p.click('.devant [data-amenage]'); await libre('[data-libre=facade]', '#123456'); await p.click('[data-toit=mousse]'); await o.voir('couleurs'); e = await o.lu(); assert.equal(e.facade, '#123456'); assert.equal(e.toit, 'mousse');
    await p.reload(); await p.waitForSelector('#scene .piece'); assert.deepEqual((await o.lu()).salles, e.salles);
    // une sauvegarde abîmée ne casse rien
    await p.evaluate(() => { const s = JSON.parse(localStorage['ouJeLaiMis.v1']); s.facade = 'url(x)'; s.salles.push({ id: 'zz', nom: 'A', g: 'constructor' }, null); s.salles[0].c = '"><img>'; s.salles[0].e = 'toString'; s.retouches.push({ id: 'nimporte', nom: 'x' }, 4); localStorage['ouJeLaiMis.v1'] = JSON.stringify(s); });
    await p.reload(); await p.waitForSelector('#scene .piece'); await p.click('#bChez'); await p.click('[data-piece=salon]'); await p.click('#bLieu'); e = await o.lu(); assert.equal(e.salles.length, 7); assert.equal(e.salles[0].c, null); assert.equal(e.salles[0].e, 1); assert.equal(e.facade, null); assert.equal(e.retouches.some(q => q.id === 'nimporte'), false); assert.equal(e.objets[0].piece, k);
  },
  async reagencer(p, o, c) {
    // appui long puis glisser : change de place, d'étage, ouvre un étage vide, s'annule
    const cadre = k => p.locator(`#scene [data-p="${k}"] .cadre`).first().boundingBox(), milieu = b => [b.x + b.width / 2, b.y + b.height / 2], base = { bureau: 2, cuisine: 1 }, etage = async k => (await o.lu()).retouches.find(q => q.id === k)?.e ?? base[k], rang = () => p.evaluate(() => { const b = q => q.querySelector('.cadre').getBBox(), l = [...document.querySelectorAll('#scene .piece')], y = b(l.find(q => q.dataset.p === 'salon')).y; return l.filter(q => b(q).y === y && !/parents|voiture|box/.test(q.dataset.p)).sort((a, c) => b(a).x - b(c).x).map(q => q.dataset.p); });
    const tenir = async k => { await p.mouse.move(...milieu(await cadre(k))); await p.mouse.down(); await p.waitForTimeout(520); await p.waitForSelector('.portee', { state: 'attached' }); }, pause = () => p.waitForTimeout(80);
    await o.ranger('Tente', async () => { await p.click('#mini [data-p=salon]'); }); await o.maison(); await p.waitForTimeout(100); const avant = await rang();
    // d'un bout à l'autre du même étage
    await tenir('salon'); const f = await cadre(avant.at(-1)); await p.mouse.move(f.x + f.width - 3, f.y + 30, { steps: 5 }); await pause(); assert.equal(await p.locator('#repere:not([hidden])').count(), 1); await o.voir('meme'); await p.mouse.up(); await pause();
    assert.deepEqual(await rang(), [...avant.filter(k => k !== 'salon'), 'salon']); assert.equal((await o.lu()).objets[0].piece, 'salon'); assert.equal(await p.locator('#feuille.vue').count(), 0); assert.equal(await p.locator('#zones,.portee').count(), 0); await o.message('Salon : rez-de-chaussée');
    await p.click('#mot button'); assert.deepEqual(await rang(), avant);
    // vers un étage qui n'existait pas
    await tenir('bureau'); const z = await p.locator('[data-z="5"] rect').boundingBox(); await p.mouse.move(...milieu(z), { steps: 5 }); await pause(); assert.equal(await p.locator('[data-z="5"].vise').count(), 1); await o.voir('etage'); await p.mouse.up(); await pause(); assert.equal(await etage('bureau'), 5); assert.equal((await o.lu()).retouches.find(q => q.id === 'bureau').e, 5); await o.voir('apres');
    // retour à l'étage d'origine : plus d'étage noté à part
    await tenir('bureau'); await p.mouse.move(...milieu(await cadre('chambre')), { steps: 5 }); await pause(); await p.mouse.up(); await pause(); assert.equal(await etage('bureau'), 2); assert.equal((await o.lu()).retouches.find(q => q.id === 'bureau').e, null);
    // lâchée dehors ou Échap : rien ne change
    const j = JSON.stringify((await o.lu()).retouches); await tenir('cuisine'); await p.mouse.move(5, 5, { steps: 4 }); await pause(); await p.mouse.up(); await pause(); await tenir('cuisine'); await p.mouse.move(...milieu(await cadre('chambre')), { steps: 4 }); await p.keyboard.press('Escape'); await p.mouse.up(); await pause(); assert.equal(JSON.stringify((await o.lu()).retouches), j); assert.equal(await etage('cuisine'), 1);
    // le grenier reste sous le toit, un simple appui ouvre toujours la pièce, le bouton explique le geste
    await p.mouse.move(...milieu(await cadre('grenier'))); await p.mouse.down(); await o.message('reste sous le toit'); await p.mouse.up(); await p.waitForTimeout(120);
    await p.click('#scene [data-p=salon]'); await p.waitForSelector('#feuille.vue'); await o.maison(); await p.click('#bChez'); await p.click('[data-reagencer]'); await o.message('Reste appuyé'); assert.equal(await p.locator('.page.vue').count(), 0);
    // au doigt
    const t = await c.newCDPSession(p), doigt = (type, x, y) => t.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), a = milieu(await cadre('cuisine')); await doigt('touchStart', ...a); await p.waitForTimeout(560); const v = milieu(await cadre('cave')); await doigt('touchMove', (a[0] + v[0]) / 2, (a[1] + v[1]) / 2); await doigt('touchMove', ...v); await pause(); await doigt('touchEnd'); await pause(); assert.equal(await etage('cuisine'), 0);
    await p.reload(); await p.waitForSelector('#scene .piece'); assert.equal(await etage('cuisine'), 0);
  },
  async doubles(p, o) {
    // le même objet à deux endroits : deux fiches qui se connaissent
    await o.ranger('Ciseaux', async () => { await p.click('#mini [data-p=salon]'); }); await p.click('[data-aussi]'); assert.equal(await p.inputValue('#fNom'), 'Ciseaux'); assert.ok(await p.isDisabled('#bOk')); await p.click('#mini [data-p=cuisine]'); await p.click('#bOk');
    await p.waitForSelector('#feuille.vue [data-prend]'); assert.deepEqual((await o.lu()).objets.map(x => [x.nom, x.piece]), [['Ciseaux', 'salon'], ['Ciseaux', 'cuisine']]); assert.match(await p.textContent('#feuille'), /Tu en as aussi ici/); await o.voir('fiche');
    await p.click('#feuille .rang'); await p.waitForFunction(() => /salon/i.test(document.querySelector('#feuille .ou')?.textContent)); await o.maison();
    await p.click('#bCherche'); await p.fill('#q', 'ciseaux'); assert.equal(await p.locator('#res .rang').count(), 2); await o.voir('cherche'); await p.click('.page.vue .ferme');
    // depuis une autre pièce, l'objet déjà rangé ailleurs s'ajoute ; dans la même, sa fiche s'ouvre
    const poser = async k => { await p.click(`#scene [data-p=${k}]`); await p.click('[data-ici]'); await p.click('[data-modele="Valises"]'); };
    await poser('cave'); await p.click('#bOk'); await p.waitForSelector('[data-prend]'); await o.maison(); await poser('garage'); await p.click('#bOk'); await p.waitForSelector('[data-prend]'); await o.maison(); await poser('garage'); await p.waitForSelector('#feuille.vue [data-prend]'); assert.equal((await o.lu()).objets.length, 4);
    // en supprimer un laisse l'autre
    await p.click('[data-oter]'); assert.deepEqual((await o.lu()).objets.filter(x => x.nom === 'Valises').map(x => x.piece), ['cave']);
  },
  async tuto(p, o) {
    // première visite : le tour s'ouvre seul, avance avec Suivant, tient dans l'écran et ne revient pas
    const dedans = () => p.evaluate(() => { const t = document.querySelector('#tel').getBoundingClientRect(), b = document.querySelector('.bulle1').getBoundingClientRect(), h = document.querySelector('#tour .trou').getBoundingClientRect(); return b.top >= t.top && b.bottom <= t.bottom && h.left >= t.left && h.right <= t.right && h.bottom <= t.bottom; }), calme = () => p.waitForTimeout(450);
    await p.waitForSelector('#tour'); const n = await p.locator('#tour .points i').count(); assert.equal(n, 6);
    for (let i = 0; i < n; i++) { await calme(); assert.ok(await dedans(), 'étape ' + i); await o.voir('tour' + i); if (i === 1) { await p.mouse.click(30, 300); assert.equal(await p.locator('.page.vue,#feuille.vue').count(), 0); } await p.click('[data-suivant]'); }
    assert.equal(await p.locator('#tour').count(), 0); await p.reload(); await p.waitForSelector('#scene .piece'); await p.waitForTimeout(1300); assert.equal(await p.locator('#tour').count(), 0);
    // la bulle de « Chez toi » vient une fois
    await p.click('#bChez'); await p.waitForSelector('#tour'); await calme(); assert.ok(await dedans()); await o.voir('chez'); await p.click('[data-suivant]'); await calme(); assert.ok(await dedans()); await p.click('[data-suivant]'); await p.click('.page.vue .ferme'); await p.click('#bChez'); await p.waitForTimeout(900); assert.equal(await p.locator('#tour').count(), 0);
    // on peut le revoir, le passer au clavier
    await p.click('[data-tour]'); await p.waitForSelector('#tour'); assert.equal(await p.locator('.page.vue').count(), 0); await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); assert.equal(await p.locator('#tour').count(), 0);
    // la fiche d'un objet : pas au premier, seulement pour qui n'a pas passé le tour
    await o.ranger('Tente'); await p.waitForSelector('[data-prend]'); await o.maison(); await o.ranger('Valises'); await p.waitForSelector('[data-prend]'); await p.waitForTimeout(1500); assert.equal(await p.locator('#tour').count(), 0); await o.maison();
    await p.evaluate(k => { localStorage[k] = '["tour"]'; }, CLE + '.tuto'); await p.click('#bCherche'); await p.click('#res .rang'); await p.waitForSelector('#tour'); await calme(); assert.ok(await dedans()); await o.voir('fiche'); await p.click('[data-suivant]'); await calme(); assert.ok(await dedans()); await p.click('[data-suivant]'); await o.maison();
    // quelqu'un qui a déjà des objets voit une simple annonce
    await p.evaluate(k => localStorage.removeItem(k), CLE + '.tuto'); await p.reload(); await o.message('Nouveau'); assert.equal(await p.locator('#tour').count(), 0); await p.click('#mot button'); await p.waitForSelector('#tour'); await p.click('[data-passe]');
    // une adresse directe n'est pas interrompue
    await p.evaluate(() => localStorage.clear()); await p.goto(U + '?chercher'); await p.waitForSelector('#pCherche.vue'); await p.waitForTimeout(1200); assert.equal(await p.locator('#tour').count(), 0);
  },
  async piecesCompte(p, o, c) {
    // les pièces créées et retouchées suivent le compte ; un appareil resté en 1.4 ne les perd pas
    const mail = `pieces-${p.viewportSize().width}@exemple.fr`, serveur = () => SB.compte(mail), calme = () => p.waitForTimeout(1700), revenir = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const connecter = async (p, o) => { if (!await p.isVisible('#chez')) await p.click('#bChez'); await p.click('#chez [data-page=pCompte]'); await p.fill('#fMail', mail); await p.click('#bMail'); await p.fill('#fCode', '123456'); await p.click('#bValide'); await o.message('Te voilà connecté'); };
    await p.click('#bChez'); await p.click('[data-creer=salle]'); await p.fill('#fLieu', 'Dressing'); await p.click('[data-genre=dressing]'); await p.click('#bLieu'); await p.click('[data-piece=salon]'); await p.fill('#fLieu', 'Séjour'); await p.click('#bLieu'); await p.click('#pChez > .ferme');
    const k = 'chambre@' + (await o.lu()).salles[0].id; await p.click(`#scene [data-p="${k}"]`); await p.click('[data-ici]'); await p.click('[data-modele="Valises"]'); await p.click('#bOk'); await p.waitForSelector('[data-prend]'); await o.maison(); await connecter(p, o); await calme();
    const d = serveur().donnees; assert.equal(d.objets[0].piece, 'chambre'); assert.equal(d.objets[0].chez, k.split('@')[1]); assert.equal(d.salles[0].nom, 'Dressing');
    await essai.autre(c, async (p2, o2) => {
      await connecter(p2, o2); await calme(); let x = await o2.lu(); assert.equal(x.salles[0].nom, 'Dressing'); assert.equal(x.objets[0].piece, k); assert.equal(x.retouches[0].nom, 'Séjour');
      delete serveur().donnees.salles; delete serveur().donnees.retouches; serveur().version++; await revenir(p); await calme(); await revenir(p2); await calme();
      for (const y of [o, o2]) { x = await y.lu(); assert.equal(x.salles.length, 1); assert.equal(x.retouches.length, 1); assert.equal(x.objets[0].piece, k); assert.ok(x.pieces.includes(k)); } assert.equal(serveur().donnees.salles.length, 1);
      const v = serveur().version; await revenir(p); await revenir(p2); await calme(); assert.equal(serveur().version, v, 'rien à dire : rien écrit');
    });
  },
  async maisonsCompte(p, o, c) {
    // les maisons et les lieux suivent le compte, et un appareil resté en 1.4 ne perd rien
    const mail = `maisons-${p.viewportSize().width}@exemple.fr`, serveur = () => SB.compte(mail), calme = () => p.waitForTimeout(1700), revenir = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const connecter = async (p, o) => { if (!await p.isVisible('#chez')) await p.click('#bChez'); await p.click('#chez [data-page=pCompte]'); await p.fill('#fMail', mail); await p.click('#bMail'); await p.fill('#fCode', '123456'); await p.click('#bValide'); await o.message('Te voilà connecté'); };
    await p.click('#bChez'); await p.click('[data-creer=maison]'); await p.fill('#fLieu', 'Appart'); await p.click('#bLieu'); await p.click('[data-creer=lieu]'); await p.fill('#fLieu', 'Travail'); await p.click('[data-type=travail]'); await p.click('#bLieu'); await p.click('#pChez > .ferme'); await o.ranger('Tente');  await o.maison();
    const e = await o.lu(), m = e.maisons[0].id; assert.equal(e.objets[0].piece.split('@')[1], m); await connecter(p, o); await calme();
    const d = serveur().donnees; assert.equal(d.objets[0].chez, m); assert.ok(!d.objets[0].piece.includes('@')); assert.equal(d.lieux[0].nom, 'Travail');
    await essai.autre(c, async (p2, o2) => {
      await connecter(p2, o2); await calme(); let x = await o2.lu(); assert.equal(x.maisons[0].nom, 'Appart'); assert.equal(x.objets[0].piece, e.objets[0].piece); assert.equal(x.lieux.length, 1); assert.ok(x.pieces.includes('salon@' + m));
      delete serveur().donnees.maisons; delete serveur().donnees.lieux; serveur().version++; await revenir(p); await calme(); await revenir(p2); await calme();
      for (const y of [o, o2]) { x = await y.lu(); assert.equal(x.maisons.length, 1); assert.equal(x.lieux.length, 1); assert.equal(x.objets[0].piece, e.objets[0].piece); } assert.equal(serveur().donnees.maisons.length, 1);
      const v = serveur().version; await revenir(p); await revenir(p2); await calme(); assert.equal(serveur().version, v, 'rien à dire : rien écrit');
    });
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
    let s = await o.lu(); assert.equal(s.objets.length, 2); assert.equal(s.code, '1357'); assert.equal(s.mode, 'sombre'); assert.ok(s.pieces.includes('box')); await p.waitForFunction(() => !document.querySelector('iframe'));
    await p.goto(U); await p.click('#bCherche'); await p.waitForSelector('#res img'); await p.click('#pCherche .ferme'); await p.waitForTimeout(400); // le retour dans l'historique se termine
    // l'ancienne copie est effacée ; un objet ajouté après coup là-bas rejoint les autres sans doublon
    await p.goto(SITE + '/ou-je-l-ai-mis/semer.html'); assert.equal(await p.evaluate(k => localStorage.getItem(k), CLE), null);
    await p.evaluate(k => localStorage.setItem(k, JSON.stringify({ objets: [{ id: 'o1', nom: 'Vieux', piece: 'bureau' }, { id: 'o3', nom: 'Tente', piece: 'cave' }], pieces: ['cave'] })), CLE);
    await p.goto(U); await o.message('Ton objet a suivi'); s = await o.lu(); assert.deepEqual(s.objets.map(x => x.nom).sort(), ['Bijoux', 'Passeports', 'Tente']);
    // une autre page ne peut rien lire
    await p.goto(SITE + '/ou-je-l-ai-mis/semer.html'); await p.evaluate(k => localStorage.setItem(k, '{"objets":[],"pieces":[]}'), CLE);
    assert.equal(await p.evaluate(() => new Promise(ok => { const f = document.createElement('iframe'); f.src = 'transfert.html'; addEventListener('message', e => ok(e.data)); f.onload = () => { f.contentWindow.postMessage({ type: 'donne' }, '*'); setTimeout(() => ok('rien'), 500); }; document.body.append(f); })), 'rien');
  },
  async enquete(p, o) {
    // un objet jamais noté : on l'élimine endroit par endroit, puis il se range tout seul
    await p.click('#bCherche'); await p.fill('#q', "où est l'escabeau"); await o.voir('recherche'); await p.click('[data-enquete="escabeau"]'); await p.waitForSelector('#bPasLa'); await p.waitForTimeout(900); await o.voir('question');
    const lu = () => p.textContent('#feuille h2'), vus = [await lu()]; assert.equal(await p.locator('#scene .piece.sel').count(), 1); assert.ok(await p.locator('#scene .piece.on').count() > 3);
    for (let i = 0; i < 3; i++) { await p.click('#bPasLa'); vus.push(await lu()); } assert.equal(new Set(vus).size, 4); assert.ok(!vus.some(v => /Tiroir|Poches|Vide/.test(v)), 'un escabeau ne tient pas dans un tiroir'); await p.waitForTimeout(900); await o.voir('quatrieme');
    while (await p.locator('#bEncore').count() && !await p.click('#bEncore') || !await p.locator('#scene [data-p=cuisine].on').isVisible() || /voiture|parents/.test(await p.textContent('#feuille .ou'))) await p.click('#bPasLa'); await p.click('#scene [data-p=cuisine]'); assert.match(await p.textContent('#feuille .ou'), /cuisine/); const ici = (await lu()).replace(' ?', ''); await p.click('#bTrouve'); await p.click('#bTroisNon'); assert.equal(await p.locator('#feuille.vue').count(), 0); await p.click('#bCherche'); await p.fill('#q', 'escabeau'); await p.click('#res .rang'); await p.waitForSelector('[data-modif]');
    let s = await o.lu(); assert.equal(s.objets.length, 1); assert.equal(s.objets[0].nom, 'Escabeau'); assert.equal(s.objets[0].piece, 'cuisine'); assert.equal(s.objets[0].precis, ici);
    // l'objet a bougé : son endroit noté n'est plus proposé, l'endroit trouvé remplace l'ancien
    await o.voir('fiche'); await p.click('[data-enquete]'); await p.waitForSelector('#bPasLa'); const d = await lu(); assert.notEqual(d.replace(' ?', ''), ici); await p.click('#bTrouve'); await p.waitForSelector('[data-modif]'); s = await o.lu(); assert.equal(s.objets.length, 1); assert.match(s.objets[0].avant, /Cuisine/); await p.click('#mot button'); assert.equal((await o.lu()).objets[0].piece, 'cuisine'); await p.click('#feuille [data-enquete]'); await p.waitForSelector('#bPasLa'); await p.click('#bTrouve'); await p.waitForSelector('[data-modif]'); await o.maison();
    // un endroit déjà utilisé pour le même genre d'objet passe devant, avec la raison
    await o.ranger('Marteau', () => p.fill('#fPrecis', 'Caisse rouge')); await o.maison(); await p.click('#bCherche'); await p.fill('#q', 'tournevis'); await p.click('#res [data-enquete]'); await p.waitForSelector('#bPasLa'); assert.match(await p.textContent('#feuille'), /Tu y ranges déjà : Escabeau/); await p.click('#bPasLa'); assert.match(await p.textContent('#feuille'), /Caisse rouge.*Tu y ranges déjà : Boîte à outils/s);
    // jusqu'au bout, puis le reste de la maison, puis le bouton Retour
    // après quatre endroits : « Que faire ? » ; on peut aussi chercher encore, jusqu'au bout
    for (let i = 0; i < 3; i++) await p.click('#bPasLa'); await p.waitForSelector('#bPerdu.plein'); await o.voir('bilan'); assert.match(await p.textContent('#feuille'), /4 endroits vérifiés.*Toujours rien/s);
    for (;;) { if (await p.locator('#bPasLa').count()) await p.click('#bPasLa'); else if (await p.locator('#bEncore').count()) await p.click('#bEncore'); else break; } assert.match(await p.textContent('#feuille'), /fait le tour/);
    await p.click('#bAilleurs'); assert.equal(await p.inputValue('#fNom'), 'Tournevis'); await p.click('#pRange .ferme'); assert.equal(await p.locator('#scene.zoom').count(), 0);
    await p.click('#bCherche'); await p.fill('#q', 'doudou'); await p.click('#res [data-enquete]'); await p.waitForSelector('#bPasLa'); await p.goBack(); await p.waitForTimeout(300); assert.equal(await p.locator('#scene.enq').count(), 0); assert.equal(await p.locator('#feuille.vue').count(), 0);
  },
  async perdu(p, o) {
    // une page « J'ai perdu… » : l'enquête part toute seule dans son cadre, puis trois choses à noter, puis l'installation
    await p.goto(U + 'perdu/cles/'); assert.match(await p.textContent('h1'), /clés/); const m = p.frameLocator('iframe'); await m.locator('#bPasLa').waitFor(); await o.voir('page'); await p.screenshot({ path: '/tmp/perdu-entiere.png', fullPage: true });
    assert.match(await m.locator('#feuille').textContent(), /Clés/); await m.locator('#bPasLa').click(); await m.locator('#bTrouve').click(); await m.locator('#bTroisOui').waitFor(); await o.voir('trois'); await m.locator('#bTroisOui').click();
    assert.match(await m.locator('#feuille h2').textContent(), /Passeports/); await o.voir('question'); await m.locator('#scene [data-p=bureau]').click(); await m.locator('text=2 sur 3').waitFor();
    const avant = await m.locator('#feuille h2').textContent(); await m.locator('#bTroisSuite').click(); assert.notEqual(await m.locator('#feuille h2').textContent(), avant);
    await m.locator('#scene [data-p=cuisine]').click(); await m.locator('text=3 sur 3').waitFor(); await m.locator('#scene [data-p=chambre]').click(); await m.locator('#bTroisInst').waitFor(); await o.voir('fin'); await m.locator('#bTroisInst').click();
    await p.waitForSelector('#pInst.vue, #pInst.on, #inst p'); const s = await o.lu(); assert.equal(s.objets.length, 4); assert.equal(s.objets[1].piece, 'bureau'); assert.ok(s.masques.includes('trois'));
    await p.goto(U + 'perdu/carte-identite/'); await p.frameLocator('iframe').locator('#bPasLa').waitFor(); assert.match(await p.frameLocator('iframe').locator('#feuille').textContent(), /Carte d'identité/);
    // vraiment perdu : dans la page, on descend aux solutions ; depuis l'appli, on ouvre la bonne page
    await p.frameLocator('iframe').locator('#bPerdu').click(); await p.waitForFunction(() => Math.abs(document.getElementById('solutions').getBoundingClientRect().top) < 40); await o.voir('solutions');
    for (const [q, u] of [['mon passeport', 'perdu/passeport/#solutions'], ['ma bague', 'perdu/#solutions']]) { await p.goto(U + '?enquete=' + q); await p.click('#bPerdu'); await p.waitForURL(U + u); }
    // la page d'accueil des objets perdus, puis les raccourcis de l'icône
    await p.goto(U + 'perdu/'); await p.waitForTimeout(400); await p.fill('input[name=enquete]', 'ma télécommande'); await p.click('form button'); await p.frameLocator('iframe').locator('#bPasLa').waitFor(); assert.match(await p.frameLocator('iframe').locator('#feuille').textContent(), /Télécommande.*canapé/s); await o.voir('accueil');
    for (const [q, vu] of [['chercher', '#q'], ['perdu', '#q[placeholder^="Qu"]'], ['ranger', '#quoi']]) { await p.goto(U + '?' + q); await p.waitForSelector(vu, { state: 'visible' }); assert.equal(new URL(p.url()).search, ''); }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  },
  async compte(p, o, c) {
    const mail = `essai-${p.viewportSize().width}@exemple.fr`, serveur = () => SB.compte(mail);
    const connecter = async (p, o) => { if (!await p.isVisible('#pCompte')) { await p.click('#bChez'); await p.click('#chez [data-page=pCompte]'); } await p.fill('#fMail', mail); await p.click('#bMail'); await p.fill('#fCode', '000000'); await p.click('#bValide'); await p.waitForFunction(() => /pas le bon/.test(document.querySelector('#faute').textContent)); await p.fill('#fCode', '123456'); await p.click('#bValide'); await o.message('Te voilà connecté'); };
    const calme = () => p.waitForTimeout(1700), fermer = async p => { while (await p.locator('.page.vue').count()) await p.click('.page.vue .ferme'); };
    const revenir = (p) => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    // un objet avec photo, noté avant le compte, y entre
    await o.voir('accueil'); await o.ranger('Passeports', async () => { await p.setInputFiles('#f1', PHOTO); await p.click('#cp'); await p.fill('#fPrecis', 'Tiroir'); }); await o.maison();
    await p.click('#bChez'); await o.voir('chez'); await p.click('#chez [data-page=pCompte]'); await o.voir('mail'); await connecter(p, o); await o.voir('connecte'); await calme();
    assert.equal(serveur().donnees.objets.length, 1); assert.match(serveur().donnees.objets[0].photo, /^[0-9a-f]{40}$/); assert.equal(serveur().photos.size, 1); assert.doesNotMatch(JSON.stringify(serveur().donnees), /data:image/);
    // deuxième téléphone, avec son propre objet
    await essai.autre(c, async (p2, o2) => {
      await o2.ranger('Tente'); await o2.maison(); await connecter(p2, o2); await o2.message('1 objet retrouvé'); await fermer(p2); await p2.waitForTimeout(1500);
      assert.deepEqual((await o2.lu()).objets.map(x => x.nom).sort(), ['Passeports', 'Tente']); await p2.click('#bCherche'); await p2.waitForSelector('#res img'); await fermer(p2);
      // chacun change une chose sans réseau, puis les deux se retrouvent
      await fermer(p); await revenir(p); await calme(); assert.equal((await o.lu()).objets.length, 2);
      SB.couper(mail, true);
      const modifier = async (p, nom, f) => { await p.click('#bCherche'); await p.fill('#q', nom); await p.click('#res .rang'); await p.waitForSelector('[data-modif]'); await f(); };
      await modifier(p, 'Passeports', async () => { await p.click('[data-modif]'); await p.fill('#fPrecis', 'Coffre'); await p.click('#bOk'); await o.maison(); });
      await modifier(p2, 'Passeports', async () => { await p2.click('[data-modif]'); await p2.click('#plus summary'); await p2.fill('#fValeur', '86'); await p2.click('#bOk'); await o2.maison(); });
      await modifier(p2, 'Tente', () => p2.click('[data-oter]')); await calme();
      await p.click('#bChez'); await p.click('.devant [data-amenage]'); await p.fill('#fMaison', 'Chez nous'); await p.click('.amenage .plein'); await fermer(p); await calme();
      SB.couper(mail, false); await p2.waitForTimeout(5000);
      await revenir(p2); await calme(); await revenir(p); await calme(); await revenir(p2); await calme();
      for (const x of [o, o2]) { const l = (await x.lu()).objets; assert.equal(l.length, 1); assert.equal(l[0].precis, 'Coffre'); assert.equal(l[0].valeur, 86); assert.equal(l[0].photo, 1); assert.equal((await x.lu()).nom, 'Chez nous'); }
      // un appareil resté en 1.3 renvoie le compte sans le nom : il n'est pas perdu
      delete serveur().donnees.nom; serveur().version++; await revenir(p); await calme(); await revenir(p2); await calme(); for (const x of [o, o2]) assert.equal((await x.lu()).nom, 'Chez nous'); assert.equal(serveur().donnees.nom, 'Chez nous');
      const ecrits = serveur().version; await revenir(p); await revenir(p2); await calme(); assert.equal(serveur().version, ecrits, 'rien à dire : rien écrit');
      // un objet ajouté là-bas pendant une saisie ici : la saisie n'est pas dérangée
      await p.click('#bRange'); await p.fill('#quoi', 'Perceuse'); await p.keyboard.press('Enter'); await o2.ranger('Escabeau'); await o2.maison(); await p2.waitForTimeout(1500);
      await revenir(p); await calme(); assert.equal(await p.inputValue('#fNom'), 'Perceuse'); if (await p.isDisabled('#bOk')) await p.click('#mini [data-p=salon]'); await p.click('#bOk'); await o.maison(); await calme(); await calme();
      assert.deepEqual((await o.lu()).objets.map(x => x.nom).sort(), ['Escabeau', 'Passeports', 'Perceuse']);
    });
    // la session revient au démarrage, puis déconnexion : les objets restent ici
    await p.reload(); await p.waitForTimeout(800); await p.click('#bChez'); assert.match(await p.textContent('#chez'), new RegExp(mail)); await p.click('#chez [data-page=pCompte]'); await p.click('#bDeco'); await o.message('déconnecté'); assert.equal((await o.lu()).objets.length, 3);
    await connecter(p, o); assert.equal((await o.lu()).objets.length, 3); await p.click('#bSuppr'); await o.voir('supprimer'); await p.click('#bSuppr2'); await o.message('Compte supprimé'); assert.equal(serveur(), undefined); assert.equal((await o.lu()).objets.length, 3);
  },
  async rappel(p, o) {
    // sans compte : à partir de trois objets, on prévient à l'ouverture, puis de moins en moins souvent
    const la = () => p.locator('#tour.rappel').count(), ouvrir = async () => { await p.reload(); await p.waitForSelector('#scene .piece'); await p.waitForTimeout(2100); };
    const ilYA = j => p.evaluate(j => { const r = JSON.parse(localStorage['ouJeLaiMis.rappelCompte']); r.t = Date.now() - j * 864e5; localStorage['ouJeLaiMis.rappelCompte'] = JSON.stringify(r); }, j);
    await o.ranger('Tente'); await o.maison(); await o.ranger('Valises'); await o.maison(); await ouvrir(); assert.equal(await la(), 0);
    await o.ranger('Passeports'); await o.maison(); await ouvrir(); assert.equal(await la(), 1); assert.match(await p.textContent('#tour'), /risques de perdre tes 3 objets/); await o.voir('fenetre');
    assert.ok(await p.evaluate(() => { const t = document.querySelector('#tel').getBoundingClientRect(), b = document.querySelector('.bulle1').getBoundingClientRect(); return b.top >= t.top + 50 && b.bottom <= t.bottom; }));
    await p.click('[data-tard]'); assert.equal(await la(), 0);
    for (const [avant, apres] of [[6, 8], [13, 15], [29, 31]]) { await ilYA(avant); await ouvrir(); assert.equal(await la(), 0); await ilYA(apres); await ouvrir(); assert.equal(await la(), 1); }
    await p.goBack(); assert.equal(await la(), 0); assert.match(p.url(), /ou-je-l-ai-mis/); // le bouton Retour du téléphone la ferme
    await ilYA(31); await ouvrir(); await p.click('[data-relier]'); await p.waitForSelector('#pCompte.vue #fMail'); assert.equal(await la(), 0);
    // relié : plus de rappel ; déconnecté : il le dit
    await p.fill('#fMail', `rappel-${p.viewportSize().width}@exemple.fr`); await p.click('#bMail'); await p.fill('#fCode', '123456'); await p.click('#bValide'); await o.message('Te voilà connecté'); await p.waitForTimeout(1700);
    await ilYA(31); await ouvrir(); assert.equal(await la(), 0);
    await p.click('#bChez'); await p.click('#chez [data-page=pCompte]'); await p.click('#bDeco'); await o.message('déconnecté'); await ouvrir(); assert.match(await p.textContent('#tour.rappel'), /Tu es déconnecté/);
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
