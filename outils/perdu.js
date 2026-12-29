// Pages « J'ai perdu… » : node outils/perdu.js écrit perdu/, sitemap.xml et robots.txt.
// Chaque page lance l'enquête de l'appli dans un cadre (même adresse, donc mêmes objets enregistrés).
// Démarches vérifiées le 29/12/2026 sur service-public.gouv.fr, justice.fr : les relire une fois par an (VERIFIE).
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), U = 'https://ou-je-l-ai-mis.tiroirdeshabitudes.com/';
const VERIFIE = '29 décembre 2026', JOUR = '2026-12-29', SP = 'https://www.service-public.gouv.fr/particuliers/vosdroits/', J = 'https://www.justice.fr/fiche/';
const a = (u, t) => `<a href="${u}">${t}</a>`, ol = l => `<ol>${l.map(x => `<li>${x}</li>`).join('')}</ol>`, ul = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;

const PAGES = [
{ slug: 'cles', nom: 'clés', court: 'Mes clés', h1: 'J\'ai perdu mes clés', titre: 'J\'ai perdu mes clés : où chercher dans la maison',
  meta: 'Clés introuvables ? Une maison s\'allume pièce par pièce et te propose un endroit à la fois. Gratuit, sans inscription.',
  chapo: 'Respire. Regarde l\'endroit proposé, puis réponds « Pas là » ou « Trouvé ! ».',
  corps: `<h2>Refais le trajet de ton retour</h2><p>Les clés s'égarent surtout au moment où l'on rentre les mains pleines. Repars de la porte d'entrée et refais les mêmes gestes : poser les courses, enlever le manteau, aller aux toilettes, brancher le téléphone.</p>
${ul(['<b>La serrure</b>, côté extérieur. On les y laisse plus souvent qu\'on ne croit.', '<b>Les sacs de courses</b>, le frigo et le plan de travail, si tu as tout posé d\'un coup.', '<b>Les poches</b> du manteau d\'hier, pas seulement celui d\'aujourd\'hui.', '<b>Entre les coussins</b> du canapé : passe la main, ne te contente pas de regarder.', '<b>Sous le siège de la voiture</b>, côté conducteur.'])}
<h2>Elles ne sont vraiment pas à la maison ?</h2><p>Appelle le dernier endroit où tu t'en es servi, puis le service des objets trouvés de ta commune. Si ton adresse se trouve sur le trousseau ou dans le sac disparu avec, fais changer la serrure sans attendre et préviens ton assurance. Si tu es locataire, préviens aussi ton propriétaire.</p>
<h2>Pour la prochaine fois</h2><p>Choisis une seule place, près de la porte, et note surtout où se trouve <b>la clé de secours</b>. C'est elle qu'on cherche le jour où l'autre manque.</p>` },
{ slug: 'doudou', nom: 'doudou', court: 'Le doudou', h1: 'Doudou perdu', titre: 'Doudou perdu à la maison : où chercher avant le coucher',
  meta: 'Le doudou a disparu et c\'est l\'heure du coucher ? Cherche-le pièce par pièce avec l\'enfant, un endroit à la fois. Gratuit, sans inscription.',
  chapo: 'Cherchez ensemble : l\'enfant touche les pièces, la lampe s\'allume, on va voir.',
  corps: `<h2>Cherche à hauteur d'enfant</h2><p>Un doudou suit son propriétaire. Il est donc souvent très bas, très haut parce qu'un adulte l'a ramassé, ou caché exprès.</p>
${ul(['<b>Dans le lit</b> : au fond de la couette, dans la taie, entre le matelas et le mur.', '<b>Dans une cachette</b> : une boîte de jouets, un tiroir bas, une cabane, un sac d\'école.', '<b>Dans le linge</b> : panier, tambour de la machine, pile de draps.', '<b>Dans la voiture</b> : sous le siège auto et sous le siège avant.', '<b>Dans la poussette</b> : le panier du dessous et la capote repliée.'])}
<h2>Et ce soir, s'il reste introuvable ?</h2><p>Dis la vérité simplement : on ne l'a pas trouvé, on cherchera encore demain. Propose un remplaçant pour la nuit, que l'enfant choisit. Un tissu qui porte l'odeur d'un parent peut aider.</p>
<h2>Perdu dehors</h2><p>Appelle les lieux de la journée dans l'ordre : crèche ou école, magasin, transports. Garde une photo du doudou, elle sert à le décrire et à retrouver le même modèle.</p>
<h2>Pour la prochaine fois</h2><p>Si tu as un doudou de rechange, note où il est rangé. Lave-les à tour de rôle : ils gardent la même usure, et l'échange passe mieux.</p>` },
{ slug: 'carte-vitale', nom: 'carte vitale', court: 'La carte Vitale', h1: 'J\'ai perdu ma carte Vitale', titre: 'J\'ai perdu ma carte Vitale : où chercher, puis quoi faire',
  meta: 'Cherche ta carte Vitale un endroit à la fois avant de la déclarer perdue. Sinon, les étapes pour en commander une autre, gratuitement.',
  chapo: 'Avant de la déclarer perdue, prends trois minutes pour la chercher vraiment.',
  corps: `<h2>Pense à la dernière fois qu'elle a servi</h2>${ul(['<b>Pharmacie ou médecin</b> : appelle-les, elle est peut-être restée dans le lecteur.', '<b>Avec les ordonnances</b> et les feuilles de soins, là où tu ranges les médicaments.', '<b>La poche du manteau</b> porté ce jour-là, ou un autre sac.', '<b>Le portefeuille</b> : deux cartes collées l\'une à l\'autre n\'en font qu\'une.'])}
<h2>Elle est vraiment perdue</h2>${ol([`Connecte-toi à ton compte ameli, rubrique « Mes démarches », et déclare la perte. L'application du compte ameli le permet aussi.`, 'Commande ensuite la nouvelle carte au même endroit. Compte environ deux à trois semaines.', 'En attendant, télécharge ton attestation de droits depuis ton compte et présente-la à la pharmacie ou chez le médecin.'])}
<p><b>C'est gratuit.</b> Un message ou un site qui te demande de payer pour une carte Vitale est une arnaque. Si tu dépends de la MSA, passe par ton espace MSA.</p>
<p class="source">Source : ${a(J + 'carte-vitale', 'justice.fr, carte Vitale')}.</p>` },
{ slug: 'carte-identite', nom: 'carte d\'identité', court: 'La carte d\'identité', h1: 'J\'ai perdu ma carte d\'identité', titre: 'J\'ai perdu ma carte d\'identité : cherche avant de déclarer',
  meta: 'Une carte d\'identité déclarée perdue est annulée pour de bon, même si tu la retrouves. Cherche d\'abord, un endroit à la fois, puis suis les étapes.',
  chapo: 'Cherche bien avant de déclarer : une carte déclarée perdue est annulée, même si tu la retrouves le lendemain.',
  corps: `<h2>Les endroits qu'on oublie</h2>${ul(['<b>Le scanner ou la photocopieuse</b>, si tu as envoyé un dossier récemment.', '<b>La valise ou la sacoche</b> du dernier voyage, poches intérieures comprises.', '<b>Un dossier</b> en cours : banque, location, inscription, examen.', '<b>La poche du manteau</b> porté pour voter ou retirer un colis.', '<b>Un autre membre de la famille</b> : les cartes de tout le monde ont pu voyager ensemble.'])}
<h2>Pourquoi il vaut mieux chercher d'abord</h2><p>Dès que la perte est déclarée, la carte est invalidée et on ne peut pas revenir en arrière. Si tu la retrouves ensuite, elle ne sert plus et doit être rendue à une préfecture. En revanche, si tu penses qu'on te l'a volée ou qu'elle est tombée dans la rue, n'attends pas.</p>
<h2>Elle est vraiment perdue</h2>${ol(['Tu la refais tout de suite ? Remplis la pré-demande en ligne et prends rendez-vous dans une mairie équipée, n\'importe où en France. La perte se déclare sur place, en même temps.', 'Tu la referas plus tard ? Déclare la perte au commissariat ou à la gendarmerie.', 'Prévois un timbre fiscal de <b>25 €</b>, une photo de moins de 6 mois et un justificatif de domicile. Compte plusieurs semaines.'])}
<p class="source">Sources : ${a(SP + 'F1344', 'service-public.gouv.fr, carte d\'identité perdue')} et ${a(J + 'faire-on-retrouve-carte-identite-passeport-declaration-perte-vol', 'justice.fr, carte retrouvée après déclaration')}. Tarif de France métropolitaine, pour un adulte.</p>` },
{ slug: 'permis-de-conduire', nom: 'permis de conduire', court: 'Le permis', h1: 'J\'ai perdu mon permis de conduire', titre: 'J\'ai perdu mon permis de conduire : où chercher, quoi faire',
  meta: 'Permis introuvable ? Cherche-le un endroit à la fois, dans la voiture et la maison. Sinon, la démarche en ligne, le prix et le droit de conduire en attendant.',
  chapo: 'Il voyage entre la voiture, le manteau et le portefeuille. On regarde dans cet ordre.',
  corps: `<h2>Dans la voiture, vraiment partout</h2>${ul(['<b>La boîte à gants</b>, dans la pochette de l\'assurance et du carnet d\'entretien.', '<b>Le pare-soleil</b> et le vide-poche des portières.', '<b>Entre le siège et la console</b> : une carte y glisse toute seule.', '<b>L\'autre voiture</b> du foyer, ou une voiture louée ou prêtée récemment. Appelle le loueur.', '<b>Le scanner</b>, si une location ou une assurance t\'a demandé une copie.'])}
<h2>Il est vraiment perdu</h2>${ol(['Tout se fait en ligne sur le site France Titres (ANTS) : la déclaration de perte et la demande de nouveau permis se déposent en même temps.', 'Prépare une photo-signature numérique, une pièce d\'identité, un justificatif de domicile de moins de 6 mois et <b>25 €</b>.', 'Le nouveau permis arrive par courrier, environ quinze jours après la validation de ta demande.'])}
<h2>Puis-je conduire en attendant ?</h2><p>Oui, avec l'attestation de perte. Tu la télécharges dans ton espace France Titres une fois la déclaration étudiée, et elle est valable <b>deux mois</b>.</p>
<p class="source">Source : ${a(SP + 'F34482/0_0?idFicheParent=F1727', 'service-public.gouv.fr, perte du permis')}.</p>` },
{ slug: 'carte-grise', nom: 'carte grise', court: 'La carte grise', h1: 'J\'ai perdu ma carte grise', titre: 'J\'ai perdu ma carte grise : où chercher avant le duplicata',
  meta: 'Carte grise introuvable ? Cherche-la un endroit à la fois avant de demander un duplicata, qu\'on ne peut plus annuler. Étapes, prix et délai pour rouler.',
  chapo: 'Cherche d\'abord : une fois le duplicata demandé, l\'ancienne carte ne vaut plus rien.',
  corps: `<h2>Suis les papiers de la voiture</h2>${ul(['<b>La pochette de la boîte à gants</b>, dépliée feuille par feuille.', '<b>Le dossier du dernier contrôle technique</b> ou de la dernière révision. Appelle le garage, elle y reste parfois.', '<b>Le contrat d\'assurance</b> et le dossier d\'achat de la voiture.', '<b>La sacoche ou le sac</b> du dernier trajet, et le portefeuille de l\'autre conducteur.', '<b>Le scanner</b>, si tu as préparé une vente ou un changement d\'adresse.'])}
<h2>Elle est vraiment perdue</h2>${ol(['Demande un duplicata en ligne sur le site France Titres (ANTS), ou passe par un professionnel habilité. Les préfectures ne s\'en occupent plus au guichet.', 'Prépare la déclaration de perte, un justificatif de domicile de moins de 6 mois, ta pièce d\'identité et la preuve du contrôle technique si ta voiture y est soumise.', 'Compte <b>13,76 €</b>. Un professionnel ajoute le prix de son service.'])}
<h2>Puis-je rouler en attendant ?</h2><p>Oui, <b>un mois et en France seulement</b>, avec le certificat provisoire remis après la demande.</p>
<p>Si tu la retrouves après coup, tu ne peux pas annuler le duplicata : l'ancienne est invalidée, il faut la détruire.</p>
<p class="source">Source : ${a(SP + 'F1753', 'service-public.gouv.fr, perte de la carte grise')}.</p>` },
{ slug: 'passeport', nom: 'passeport', court: 'Le passeport', h1: 'J\'ai perdu mon passeport', titre: 'J\'ai perdu mon passeport : cherche avant de le déclarer',
  meta: 'Un passeport déclaré perdu ne permet plus de voyager, même retrouvé. Cherche-le d\'abord, un endroit à la fois, puis suis les étapes.',
  chapo: 'Un passeport déclaré perdu ne permet plus de voyager, même si tu le retrouves. On cherche d\'abord.',
  corps: `<h2>Repars du dernier voyage</h2>${ul(['<b>La valise</b> et le bagage cabine : poche du couvercle, doublure, trousse de toilette.', '<b>Le sac à dos</b> ou la banane portés à l\'aéroport.', '<b>La pochette de voyage</b>, avec les billets, les adaptateurs et la monnaie étrangère.', '<b>Avec les passeports de la famille</b> : quelqu\'un les a peut-être tous rangés.', '<b>Un endroit « sûr »</b> choisi avant de partir : sous le linge, dans un livre, en haut de l\'armoire.'])}
<h2>Pourquoi ne pas déclarer trop vite</h2><p>La déclaration annule le passeport pour de bon, et l'information est transmise aux autres pays. Même retrouvé, il ne permet plus de voyager et doit être rendu à une préfecture. Si tu penses à un vol, en revanche, n'attends pas.</p>
<h2>Il est vraiment perdu</h2>${ol(['Remplis la pré-demande en ligne et prends rendez-vous dans une mairie équipée, n\'importe où en France. La perte peut se déclarer sur place.', 'Si tu ne le refais pas tout de suite, déclare la perte à la police ou à la gendarmerie.', 'Prévois <b>86 €</b> de timbre fiscal pour un adulte, une photo de moins de 6 mois et un justificatif de domicile. Compte plusieurs semaines.'])}
<p>Un départ approche ? Dans certains pays, une carte d'identité valide suffit. Vérifie sur la fiche du pays, dans les Conseils aux voyageurs du ministère des Affaires étrangères.</p>
<p class="source">Sources : ${a(SP + 'F21246?lang=fr', 'service-public.gouv.fr, passeport perdu')} et ${a(J + 'faire-on-retrouve-carte-identite-passeport-declaration-perte-vol', 'justice.fr, passeport retrouvé après déclaration')}.</p>` },
];
const ACCUEIL = { slug: '', titre: 'Retrouver un objet perdu chez soi, un endroit à la fois', h1: 'Tu as perdu quoi ?',
  meta: 'Écris ce que tu cherches : une maison s\'allume et te propose un endroit à la fois pour retrouver un objet perdu chez toi. Gratuit, sans inscription.',
  chapo: 'Écris l\'objet. La maison s\'allume, et on regarde un endroit à la fois.',
  corps: `<h2>Comment retrouver un objet perdu dans la maison</h2>${ol(['<b>Arrête-toi une minute.</b> Quand on s\'agite, on regarde dix fois au même endroit sans le voir.', '<b>Revois le dernier moment</b> où tu l\'avais en main : la pièce, l\'heure, ce que tu faisais juste après.', '<b>Un endroit à la fois.</b> Vide-le ou passe la main, puis n\'y reviens plus. C\'est ce que fait l\'enquête : « Pas là », et la lampe passe à la suite.', '<b>Demande aux autres.</b> L\'objet a peut-être été rangé par quelqu\'un qui croyait bien faire.'])}
<h2>Comment l'enquête choisit les endroits</h2><p>Elle part des cachettes courantes pour ce genre d'objet : les coussins du canapé pour une télécommande, la boîte à gants pour une carte grise. Si tu notes tes rangements dans l'appli, elle commence par les endroits que tu utilises déjà. Tout se passe sur ton appareil.</p>` };

const css = `@font-face{font-family:Gabarito;font-weight:400 900;font-display:swap;src:url(/fonts/gabarito-latin.woff2) format('woff2')}
@font-face{font-family:Figtree;font-weight:300 900;font-display:swap;src:url(/fonts/figtree-latin.woff2) format('woff2')}
:root{color-scheme:light dark;--fond:light-dark(#fcf4ee,#101d2b);--encre:light-dark(#1b2f43,#f3eee4);--gris:light-dark(#5d6672,#a5b4c2);--trait:light-dark(#ead9cc,#26394c);--lien:light-dark(#17505e,#f4c343);--mur:#17505e;--lampe:#f4c343}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--fond);color:var(--encre);font:17px/1.6 Figtree,system-ui,sans-serif}
a{color:var(--lien)}h1,h2{font-family:Gabarito,Figtree,sans-serif;font-weight:800;line-height:1.1;text-wrap:balance}
.scene{background:var(--mur);color:#fff;padding:0 16px 20px}.scene>div{max-width:1040px;margin:0 auto}
.haut{display:flex;align-items:center;gap:10px;height:52px;font-weight:700}.haut a{display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;min-height:44px}.haut img{width:28px;height:28px;border-radius:8px}
h1{font-size:clamp(27px,7.4vw,46px);margin:2px 0 6px}.chapo{margin:0 0 14px;font-size:16px;line-height:1.4;max-width:34em}
.cadre{border-radius:26px;overflow:hidden;background:#0f3d49;height:clamp(430px,calc(100svh - 170px),720px)}iframe{display:block;border:0;width:100%;height:100%}
form{display:flex;gap:8px;margin:0 0 14px}input{flex:1;font:inherit;border:0;border-radius:999px;padding:13px 18px;background:#fff;color:#1b2f43}
.b{display:inline-flex;align-items:center;justify-content:center;font:700 16px/1.2 Figtree,sans-serif;border:0;border-radius:999px;background:var(--lampe);color:#1b2f43;padding:14px 22px;text-decoration:none;cursor:pointer}
:focus-visible{outline:3px solid var(--lampe);outline-offset:3px}
main{max-width:680px;margin:0 auto;padding:8px 20px 20px}h2{font-size:25px;margin:34px 0 8px}li{margin:9px 0}ul,ol{padding-left:22px}.source,.pied{font-size:14px;color:var(--gris)}
.garde{margin:36px 0 0;padding:22px;border-radius:24px;background:var(--mur);color:#fff}.garde h2{margin:0 0 6px}.garde p{margin:0 0 16px}
.autres{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.autres li{margin:0}.autres a{display:block;padding:11px 16px;border-radius:999px;border:1.5px solid var(--trait);text-decoration:none;color:var(--encre);font-weight:600}
.pied{text-align:center;padding:24px 20px 40px}
@media(min-width:900px){.scene>.deux{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:56px;align-items:center;padding:12px 0 24px}.chapo{font-size:20px;margin-top:12px}}`;
const insec = h => h.replace(/ ([:;?!»€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
function page(p) {
  const url = U + 'perdu/' + (p.slug ? p.slug + '/' : ''), src = p.slug ? '/?enquete=' + encodeURIComponent(p.nom) : '/?perdu';
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebPage', name: p.titre, description: p.meta, url, inLanguage: 'fr', dateModified: JOUR, publisher: { '@type': 'Organization', name: 'Tiroir des Habitudes', url: 'https://tiroirdeshabitudes.com/' } }];
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${insec(p.titre)}</title>
<meta name="description" content="${insec(p.meta)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${insec(p.titre)}"><meta property="og:description" content="${insec(p.meta)}"><meta property="og:url" content="${url}"><meta property="og:image" content="https://tiroirdeshabitudes.com/applis/og/ou-je-l-ai-mis.png">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#17505e"><link rel="icon" href="/icons/icon-192.png"><link rel="manifest" href="/manifest.webmanifest">
<style>${css}</style></head><body>
<header class="scene"><div class="haut"><a href="/"><img src="/icons/icon-192.png" alt="" width="28" height="28">Où je l'ai mis${'\u00a0'}?</a></div>
<div class="deux"><div><h1>${insec(p.h1)}</h1><p class="chapo">${insec(p.chapo)}</p>${p.slug ? '' : `<form action="/" method="get" target="maison"><input name="enquete" required maxlength="60" aria-label="Objet perdu" placeholder="Ma télécommande, ma bague…" autocomplete="off" enterkeyhint="search"><button class="b">Chercher</button></form>`}</div>
<div class="cadre"><iframe name="maison" src="${p.slug ? src : '/'}" title="L'enquête : une maison où chercher, un endroit à la fois"></iframe></div></div></header>
<main>${insec(p.corps)}
<section class="garde"><h2>${insec('Garde la maison sous la main')}</h2><p>${insec('Note où tu ranges ce qui sert rarement : le jour où tu le cherches, la lampe de la bonne pièce s\'allume. C\'est gratuit et sans publicité.')}</p><a class="b" href="/?installer">Installer l'appli</a></section>
<h2>${insec(p.slug ? 'Autre chose à retrouver ?' : 'Les objets les plus recherchés')}</h2><ul class="autres">${PAGES.filter(x => x !== p).map(x => `<li><a href="/perdu/${x.slug}/">${x.court}</a></li>`).join('')}${p.slug ? `<li><a href="/perdu/">Un autre objet</a></li>` : ''}</ul></main>
<footer class="pied">${p.corps.includes('class="source"') ? `Démarches vérifiées le ${VERIFIE}. ` : ''}<a href="/confidentialite.html">Confidentialité</a> · Une appli du <a href="https://tiroirdeshabitudes.com/">Tiroir des Habitudes</a></footer>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</body></html>
`;
}
for (const p of [ACCUEIL, ...PAGES]) { const d = path.join(R, 'perdu', p.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), page(p)); }
const urls = ['', 'perdu/', ...PAGES.map(p => `perdu/${p.slug}/`)];
fs.writeFileSync(path.join(R, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${U}${u}</loc><lastmod>${JOUR}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(R, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${U}sitemap.xml\n`);
console.log(urls.length, 'adresses'); for (const p of [ACCUEIL, ...PAGES]) if (p.titre.length > 62 || p.meta.length > 160) console.log('long', p.slug, p.titre.length, p.meta.length);
