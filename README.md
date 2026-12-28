# Où je l'ai mis ?

Retrouver ce qu'on range rarement : on cherche, la lampe de la bonne pièce s'allume. En ligne sur https://ou-je-l-ai-mis.tiroirdeshabitudes.com/ (GitHub Pages, branche `main`).

- L'appli tient dans `index.html`, sans étape de construction.
- Nouvelle version : changer `VERSION` dans `index.html` et le numéro du cache dans `sw.js`, sinon les téléphones gardent l'ancienne.
- Tout est enregistré sur l'appareil : clés `ouJeLaiMis.v1…` (localStorage) et base `ou-je-l-ai-mis` (IndexedDB, photos). Ne pas les renommer, les objets des utilisateurs y sont.
- Les feuillets du Carnet n'apparaissent que si l'article est dans https://tiroirdeshabitudes.com/carnet/articles.json.
- Jusqu'au 28/12/2026 l'appli vivait sur tiroirdeshabitudes.com/ou-je-l-ai-mis/. `demenager()` y reprend les objets restés là, avec `transfert.html` du dépôt du site (copie d'essai dans `tests/ancienne-adresse/`). À retirer après le 30/06/2027.
- Essais : `npm ci`, `npx playwright install chromium`, `npm test`.
