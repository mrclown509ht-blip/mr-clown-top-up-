# Mr Clown Top Up — SITE V5

Site complet prêt à lancer en local ou à déployer.

## Lancer
1. Installer Node.js.
2. `npm install`
3. Optionnel : définir `DATABASE_URL` pour PostgreSQL.
4. Définir `ADMIN_TOKEN`.
5. `npm start`
6. Ouvrir http://localhost:3000

Sans DATABASE_URL, le site fonctionne en mode mémoire pour tester immédiatement.
Avec PostgreSQL, les commandes sont enregistrées dans `site_orders`.

Les paiements MonCash/NatCash sont actuellement des méthodes de commande manuelles; aucune API ou clé fictive n'est incluse.
