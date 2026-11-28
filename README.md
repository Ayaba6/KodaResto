# KodaResto — SaaS de gestion de restaurants

Une seule plateforme pour plusieurs restaurants :

- **Annuaire public** (`/`) : recherche par nom, ville, type de cuisine, filtre « menu du jour publié ».
- **Page restaurant** (`/r/nom-du-resto`) : menu du jour mis en avant, carte par catégories, panier, commande en livraison ou à emporter (paiement en espèces).
- **Suivi de commande** (`/commande/CODE`) : étapes en direct, livreur et son numéro, bouton WhatsApp.
- **Tableau de bord restaurant** (`/dashboard`) :
  - commandes en temps réel avec alerte sonore, changement de statut, attribution du livreur, paiement reçu ;
  - **menu du jour** : choix des plats, prix du jour, portions limitées (stock décompté automatiquement), copie du dernier menu, **partage WhatsApp en un clic** ;
  - carte (catégories, plats, photos, disponible/épuisé) ;
  - livreurs (lien personnel envoyé par WhatsApp) ;
  - paramètres (logo, couverture, horaires, frais de livraison, minimum de commande, ouvert/fermé).
- **Espace livreur** (`/livreur/LIEN`) : sans mot de passe, liste des livraisons, itinéraire, « J'ai récupéré » puis « Livrée ✓ », total encaissé.
- **Admin plateforme** (`/admin`) : valider, suspendre les restaurants, choisir leur formule (essai, mensuel, annuel), voir l'activité sur 30 jours.

Stack : Next.js 14 (App Router) + Tailwind + Supabase (base de données, authentification, temps réel, stockage des images). Déploiement sur Vercel.

---

## Installation (environ 15 minutes)

### 1. Supabase
1. Crée un projet sur https://supabase.com
2. **SQL Editor → New query** : colle tout le contenu de `supabase/schema.sql`, puis **Run**.
3. **Authentication → Providers → Email** : pendant les tests, désactive « Confirm email » (sinon il faut valider l'email avant de créer le restaurant ; les deux cas sont gérés).
4. **Project Settings → API** : copie l'URL du projet et la clé `anon public`.

### 2. En local
```bash
npm install
cp .env.example .env.local   # puis remplis les 3 variables
npm run dev
```
Ouvre http://localhost:3000

### 3. Interface super admin (c'est toi qui crées les restaurants)
1. Dans Supabase, exécute aussi `supabase/02_super_admin.sql` dans le SQL Editor.
2. Dans `.env.local`, ajoute `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API → `service_role`). Cette clé est **secrète** : ne la mets jamais dans une variable `NEXT_PUBLIC_`.
3. Crée ton compte admin dans Supabase (**Authentication → Users → Add user**, coche « Auto confirm »), puis :
```sql
update public.profiles set is_platform_admin = true
 where id = (select id from auth.users where email = 'ton-email@exemple.com');
```
4. Connecte-toi sur `/connexion` : tu arrives sur `/admin`.
   - **+ Nouveau restaurant** : infos du resto, nom et email du gérant. Le mot de passe peut être généré automatiquement. Les identifiants s'affichent ensuite, avec un bouton pour les **envoyer par WhatsApp**.
   - **Gérer** : modifier les infos, changer le statut ou la formule, redéfinir le mot de passe du gérant, supprimer le restaurant.
5. Le gérant se connecte avec ses identifiants et arrive sur son tableau de bord.

L'inscription libre est fermée : la page `/inscription` invite les restaurateurs à contacter Kodalink sur WhatsApp (`NEXT_PUBLIC_CONTACT_WHATSAPP`).

### 4. Mise en ligne sur Vercel
1. Pousse le dossier sur GitHub.
2. Sur Vercel : **Add New → Project**, importe le dépôt.
3. Ajoute les variables d'environnement `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_CONTACT_WHATSAPP` et `NEXT_PUBLIC_SITE_URL` (l'adresse finale, ex. `https://kodaresto.vercel.app`).
4. Dans Supabase → **Authentication → URL Configuration**, mets cette même adresse dans « Site URL ».

---

## Parcours de test rapide
1. Crée un restaurant depuis `/admin/nouveau`, puis connecte-toi avec les identifiants du gérant (dans une fenêtre privée).
2. Dashboard → **Carte** : crée 2 catégories et 4 plats.
3. **Menu du jour** : coche 2 plats, mets un prix du jour et 10 portions → **Publier**.
4. Dans une fenêtre privée, ouvre `/` → le restaurant affiche le badge « Menu du jour » → commande.
5. Dans le dashboard **Commandes** : la commande arrive avec un bip → Accepter → En préparation → Prête.
6. **Livreurs** : ajoute un livreur, ouvre son lien, assigne-lui la commande → il la récupère puis la livre.
7. La page de suivi du client se met à jour à chaque étape.

## Sécurité
- Toutes les tables sont protégées par RLS : un restaurant ne voit que ses données.
- Les clients et les livreurs n'ont pas de compte : ils passent par des fonctions SQL (`create_order`, `get_order_by_code`, `driver_*`) qui **recalculent les prix côté serveur**, de sorte qu'un client ne peut pas modifier le prix d'un plat.
- Un restaurateur ne peut pas s'auto-activer ni changer sa formule (trigger `protect_restaurant_status`).

## Pistes pour la suite
- Paiement Mobile Money (Orange Money / Moov) via CinetPay ou PayDunya : la colonne `payment_method` prévoit déjà `mobile_money`.
- Comptes clients (téléphone + code) avec historique des commandes.
- Pool de livreurs partagés entre restaurants.
- Abonnement des restaurants payé en ligne, notifications SMS/WhatsApp automatiques, statistiques détaillées.
