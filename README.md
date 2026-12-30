# Où je l'ai mis ?

Retrouver ce qu'on range rarement : on cherche, la lampe de la bonne pièce s'allume. En ligne sur https://ou-je-l-ai-mis.tiroirdeshabitudes.com/ (GitHub Pages, branche `main`).

- L'appli tient dans `index.html`, sans étape de construction.
- Nouvelle version : changer `VERSION` dans `index.html` et le numéro du cache dans `sw.js`, sinon les téléphones gardent l'ancienne.
- Tout est enregistré sur l'appareil : clés `ouJeLaiMis.v1…` (localStorage) et base `ou-je-l-ai-mis` (IndexedDB, photos). Ne pas les renommer, les objets des utilisateurs y sont.
- Compte facultatif : une ligne par compte dans `oj_comptes` (Supabase, projet commun aux applis du Tiroir), les photos dans le dossier privé `ou-je-l-ai-mis`. L'appli fusionne ce qui a changé ici avec ce qui a changé ailleurs (`fusion`), objet par objet. SQL et fonction de ménage des photos : `supabase/`. L'adresse de l'appli doit être dans les « Redirect URLs » de Supabase Auth ; le modèle d'e-mail commun est dans le dépôt de Séances.
- L'enquête (`THEMES`, `pistes`, `enqueter`) : pour un objet introuvable, l'appli propose un endroit à la fois. L'ordre vient d'une liste d'endroits courants par genre d'objet, puis des rangements déjà notés. Tout est calculé sur l'appareil.
- La page « Chez toi » (`chez`, `devant`) montre la maison de dehors : une fenêtre par pièce, allumée si elle contient un objet, décor selon l'heure (`ciel`) et la saison (`saison`, `fetes`). Son nom et sa façade (`S.nom`, `S.facade`) suivent le compte ; la façade colore aussi la maison en coupe.
- Habillage : chaque page est une pièce de la maison (`DECOR`, `papier`), les endroits sont des étiquettes (`.etiq`), les réglages des interrupteurs (`.inter`). Le chat attend dans la dernière pièce où l'on a rangé quelque chose (`niche`) et dans les écrans vides (`scenette`).
- Plusieurs maisons et lieux créés : une pièce s'écrit `salon@m1a2` (genre, puis identifiant du logement ou du lieu), voir `PIECES`, `S.maisons`, `S.lieux`. `S.vue` est la maison regardée, propre à l'appareil. Dans le compte, l'identifiant est à part, dans `chez`, pour qu'un appareil resté en 1.4 garde l'objet.
- Pièces au choix : une pièce créée est dans `S.salles` (clé `<pièce de base>@<identifiant>`, dessins dans `GENRES`), une pièce de base renommée, colorée ou déplacée dans `S.retouches`. `PIECES` applique les deux ; `chezQui(k)` donne la maison d'une pièce, `idK(k)` l'identifiant brut.
- Réagencer : appui long sur une pièce de la maison (`prendre`, `viser`, `suivre`, `lacher`). Pendant le geste, `plan(m,true)` montre aussi les étages vides. Le même réglage existe dans la fiche de la pièce, sans glisser.
- Tour guidé (`TOUR`, `visite`) à la première ouverture et bulles au bon moment (`CONSEILS`, `conseil`). Déjà vu : clé `ouJeLaiMis.v1.tuto`, propre à l'appareil. Pas dans un cadre, ni par une adresse directe.
- Rappel du compte (`rappelerCompte`) : sans compte et à partir de trois objets, une fenêtre à l'ouverture prévient que tout n'est que sur l'appareil. Elle revient après 7, 14, puis 30 jours (clé `ouJeLaiMis.rappelCompte`).
- Pages « J'ai perdu… » (`perdu/`) : écrites par `node outils/perdu.js`, avec `sitemap.xml` et `robots.txt`. Chacune ouvre l'appli dans un cadre avec `?enquete=…`. Les démarches (prix, délais) sont à relire une fois par an.
- Adresses directes, utilisées par les raccourcis de l'icône : `?perdu`, `?chercher`, `?ranger`, `?installer`.
- `vendor/supabase.js` (copié de `cetait-quand`) n'est chargé que si l'on se connecte.
- Les feuillets du Carnet n'apparaissent que si l'article est dans https://tiroirdeshabitudes.com/carnet/articles.json.
- Jusqu'au 28/12/2026 l'appli vivait sur tiroirdeshabitudes.com/ou-je-l-ai-mis/. `demenager()` y reprend les objets restés là, avec `transfert.html` du dépôt du site (copie d'essai dans `tests/ancienne-adresse/`). À retirer après le 30/06/2027.
- Essais : `npm ci`, `npx playwright install chromium`, `npm test`.
