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

### Qui se connecte où
| Qui | Accès | Appli à installer |
|---|---|---|
| Client | aucun compte : `/`, `/commander`, `/r/resto` | **KodaResto** (depuis le site public) |
| Gérant | `/pro` → téléphone + code PIN (ou email) | **KodaResto Pro** (depuis `/pro` ou `/connexion`) |
| Employé | `/pro` → téléphone + code PIN, créé par le gérant dans **Équipe** ; ne voit que les **Commandes** | **KodaResto Pro** |
| Livreur | lien personnel reçu sur WhatsApp, sans mot de passe | **KodaResto Pro** (ouvre directement ses livraisons) |
| Super admin | `/pro` → email + mot de passe + **double vérification** (code de l'appli d'authentification) | **KodaResto Pro** |

Chaque restaurant a aussi son **QR code et son affiche A4** à imprimer (`Dashboard → QR code & affiche`).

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
   - **+ Nouveau restaurant** : infos du resto et gérant. Par défaut, le gérant se connecte avec **son numéro de téléphone + un code PIN à 6 chiffres** (généré automatiquement si le champ est vide) ; l'option email + mot de passe reste possible. Les identifiants s'affichent ensuite, avec un bouton pour les **envoyer par WhatsApp**.
   - **Gérer** : modifier les infos, changer le statut ou la formule, redéfinir le code PIN ou le mot de passe du gérant, supprimer le restaurant.
   - **Sécurité** : active la **double vérification** (Google Authenticator, Microsoft Authenticator ou Authy).
5. Le gérant se connecte avec ses identifiants et arrive sur son tableau de bord.

L'inscription libre est fermée : la page `/inscription` invite les restaurateurs à contacter Kodalink sur WhatsApp (`NEXT_PUBLIC_CONTACT_WHATSAPP`).

### 4. Mises à jour de la base (à exécuter dans l'ordre, une seule fois)
Dans **SQL Editor**, exécute chaque fichier qui n'a pas encore été passé :
`03_droits_api.sql`, `04_position_client.sql`, `05_equipe.sql` (rôles gérant / employé), `06_double_verification.sql` (double vérification du super admin).

**Téléphone du super admin perdu ?** Exécute dans le SQL Editor (avec ton email) :
```sql
delete from auth.mfa_factors
 where user_id = (select id from auth.users where email = 'ton-email@exemple.com');
```
puis reconnecte-toi avec le mot de passe et réactive la double vérification dans **Admin → Sécurité**.

### 5. Mise en ligne sur Vercel
1. Pousse le dossier sur GitHub.
2. Sur Vercel : **Add New → Project**, importe le dépôt.
3. Ajoute les variables d'environnement `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_CONTACT_WHATSAPP` et `NEXT_PUBLIC_SITE_URL` (l'adresse finale, ex. `https://kodaresto.vercel.app`).
4. Dans Supabase → **Authentication → URL Configuration**, mets cette même adresse dans « Site URL ».
5. Adresse pro conseillée : un domaine à toi (ex. `kodaresto.bf` pour les clients et `pro.kodaresto.bf` qui pointe vers le même projet Vercel). Ajoute les domaines dans **Vercel → Settings → Domains**, puis mets à jour `NEXT_PUBLIC_SITE_URL` et la « Site URL » de Supabase.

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
- Les employés ne peuvent modifier que les commandes : la carte, le menu du jour, les livreurs et les photos sont réservés aux gérants (règles de `05_equipe.sql`).
- Avec la double vérification activée, la base ne reconnaît les droits du super admin qu'après la saisie du code (`06_double_verification.sql`) : un mot de passe volé ne suffit pas.
- La clé `SUPABASE_SERVICE_ROLE_KEY` ne sert que côté serveur (création des comptes) et ne doit jamais être publiée.

## Pistes pour la suite
- Paiement Mobile Money (Orange Money / Moov) via CinetPay ou PayDunya : la colonne `payment_method` prévoit déjà `mobile_money`.
- Comptes clients avec historique des commandes sur plusieurs téléphones.
- Code PIN reçu par SMS (fournisseur SMS local) pour qu'un gérant redéfinisse lui-même son code.
- Pool de livreurs partagés entre restaurants.
- Abonnement des restaurants payé en ligne, notifications SMS/WhatsApp automatiques, statistiques détaillées.
