# Mon dossier — compte usager des Bibliothèques de Lévis

> **Statut : implémenté** (branche `v1-mobile`). Lecture validée sur un vrai compte ; actions d'écriture à valider (voir §7).
> Analyse du portail : SirsiDynix Enterprise `5.1294` (`levi.ent.sirsidynix.net`), octobre 2026.

## 1. Fonctionnalités

| Section      | Route                  | Lecture                                                                   | Actions                                                                    |
| ------------ | ---------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Connexion    | `/compte/connexion`    | —                                                                         | Ouvrir une session (carte ou identifiant + NIP)                            |
| Sommaire     | `/compte`              | Alertes (retards, réservations prêtes), compteurs, prochains retours      | —                                                                          |
| Emprunts     | `/compte/emprunts`     | Titre, auteur, cote, couverture, date de retour, renouvellements, alertes | Renouveler un ou plusieurs documents                                       |
| Réservations | `/compte/reservations` | Statut, lieu de retrait, rang dans la file, échéance, couverture          | Annuler, suspendre (dates), réactiver, changer de succursale               |
| Historique   | `/compte/historique`   | Emprunts passés groupés par année, filtre local                           | Lien vers le catalogue                                                     |
| Amendes      | `/compte/amendes`      | Montant dû, détail, amendes accumulées, total payé                        | Paiement : renvoi au portail officiel                                      |
| Mon année    | `/compte/mon-annee`    | Récapitulatif de l'année en mode story (voir ci-dessous)                  | Partager une image ; lien et code QR `/mon-annee`                          |
| Profil       | `/compte/profil`       | Coordonnées (lecture seule)                                               | Succursale par défaut, langue, historique on/off ; NIP : renvoi au portail |

### Récapitulatif « Votre année à la bibliothèque »

`/compte/mon-annee` (année en cours) ou `/compte/mon-annee/2025`, ouvert par le bouton du sommaire.
Un écran par statistique, à la manière des bilans de fin d'année : total et comparaison avec
l'année précédente, mois le plus occupé, plume (auteur) de l'année, série de l'année et prochain
tome, rythme (documents rendus), mois consécutifs, puis un écran de partage.

- **Saison**, comme les bilans de fin d'année : l'année en cours n'ouvre que le **15 novembre** ;
  avant, `/compte/mon-annee/2026` invite à revenir à la fin de l'année (après la connexion, comme
  tout le dossier, mais sans lire le portail) et
  l'image de partage répond 404. Les années passées restent toujours accessibles. Sans année
  précise, `/compte/mon-annee` ouvre en janvier l'année qui vient de finir. Le bouton du sommaire
  n'apparaît que du 15 novembre au 31 janvier (`isRecapOpen`, `defaultRecapYear`,
  `recapSeasonYear`).
- **Période** : l'année « 2026 » va du 1er novembre 2025 au 31 octobre 2026 (`recapYearOf`,
  `PERIOD_MONTHS`, `periodText`), comme Spotify qui s'arrête fin octobre. À l'ouverture, le
  15 novembre, plus aucun emprunt n'y entre : un bilan partagé ne bouge plus (seul le rythme,
  qui ne compte que les documents rendus, peut encore changer un peu). Chaque emprunt compte une
  fois, dans une seule année, sans trou. La période est écrite sur l'écran du total, l'écran de
  partage et l'image.
- **Calcul** (`src/lib/account/recap.ts`, pur et testé) à chaque visite, à partir de
  `getYearLoans` : l'historique (documents **rendus** seulement, sans ID ni ISBN) et les emprunts
  en cours, dont la date d'emprunt est estimée (échéance − (renouvellements + 1) × 21 jours).
  Série et auteur sont tirés du titre et du nom (`parseTitle`, `parseAuthor`) ; les couvertures
  des tomes et le prochain tome viennent du catalogue (`getSeries`). Rien n'est stocké.
- **Comparaison avec l'année précédente** : seulement si l'historique couvre toute cette année
  (`since` au plus tard le `periodStart` de l'année − 1) ; sinon « Votre première année dans
  l'historique ».
- **Pannes** : `error.tsx` du récapitulatif (`PortalUnavailable`, comme Mon dossier ; `retry`
  relit le portail). Le catalogue n'est que décor (série, avant-goût) : son absence ne fait
  jamais tomber la page.
- **Réservation arrivée annulée** (`isCancelledHold`) : un document rendu le jour même de son
  emprunt est écarté de tout le bilan. Le portail ne permet pas d'annuler une réservation
  arrivée : il faut l'emprunter puis la rendre aussitôt. L'historique ne donne que la date, sans
  l'heure : un vrai document rendu le jour même est écarté aussi (cas rare).
- **Suite de la série** (`nextInSeries`, `seriesVolumesRead`) : le premier tome que la
  bibliothèque possède **après** le plus haut lu de l'année et jamais emprunté (toutes années
  confondues). Un tome sauté n'est pas proposé. Rien après : « Vous êtes à jour » avec le dernier
  tome de la bibliothèque (le catalogue ne dit pas si la série est finie).
- **Récit** (`src/components/recap/`) : écrit ici plutôt qu'avec `react-insta-stories`, évalué
  et écarté (aucun rôle ARIA, zones de toucher en `<div>`, rien pour les animations réduites).
  Toucher à droite ou à gauche, appui long pour suspendre, glisser vers le bas pour fermer ;
  flèches, Espace et Échap au clavier ; bouton pause toujours visible ; onglet caché = pause.
  Animations CSS (`globals.css`) : supprimées, avec l'avance automatique, si l'usager réduit les
  animations ; le lecteur d'écran annonce chaque écran et lit les valeurs finales.
- **Écran d'ouverture** : un rideau, sans avance automatique. Prénom lettre par lettre, phrases
  qui se précisent une à une, l'année en rouleaux de machine à sous puis une gerbe d'étincelles,
  et « C'est parti » qui respire (toucher à droite ou flèche : même effet). En fond, les
  derniers documents de l'année (`glimpse`, 12 au plus), floutés : couverture du catalogue
  (`editionCovers`) pour les emprunts en cours, couverture typographique pour l'historique.
- **Musique** (`public/Pages_of_the_Year.mp3`, `src/lib/account/recap-sound.ts`) : lancée
  seulement dans le geste « C'est parti ». Arriver sur la page par un clic ne suffit pas : un
  code QR ou un lien ouvert depuis une autre application arrive sans geste, et Safari exige que
  `play()` soit appelé dans le geste lui-même. Elle suit les pauses (bouton, appui long, onglet
  caché), baisse sur l'écran de partage, s'arrête au retour au rideau. Bouton pour la couper,
  toujours visible (WCAG 1.4.2) ; le choix est retenu dans `localStorage`, et le fichier n'est
  pas préchargé si elle est coupée. Le fondu de volume est sans effet sur iPhone.
- **Profil de lecture** (`readerProfile`) : un nom épicène, le premier trait marquant de l'année
  (« Marathon de séries », « Lecture éclair », « Exploration tous azimuts », « Rat de
  bibliothèque », sinon « Belle découverte »), avec sa raison ; écran du récit et ruban de l'image.
- **Partage** : `/compte/mon-annee/partage?annee=2026` produit à la demande une image story
  (`next/og`), jamais stockée, `no-store` comme tout `/compte`. Le dernier écran la charge dès
  l'arrivée et l'affiche en aperçu (adresse `blob:` en mémoire, libérée en quittant) ; le partage
  envoie ce même fichier, dans le geste (Safari refuse un partage après un long chargement).
  Chaque variante (avec ou sans titres) n'est produite qu'une fois par visite (`SharePreviews`,
  dans `YearStory`) : chaque image coûte deux lectures du portail. Route lue par `fetch` :
  `readAccount` (sans redirection) et 401 si la session manque ou a expiré, jamais la page de
  connexion en HTML ; le client vérifie aussi `content-type: image/png`. Adresse du lien :
  `publicOrigin` (première valeur des en-têtes `x-forwarded-*`). Faits de l'image :
  `shareFacts` (testé). Chiffres seulement, sauf si
  l'usager coche « plume et série » (`&titres=1`) ; aucune couverture du portail (#20). Style
  affiche : total géant, ruban du profil, faits marquants. Police Inter (OFL) réduite aux
  caractères latins (`assets/polices/`, ~50 Ko par graisse), lue avec `fs` et incluse au
  déploiement par `outputFileTracingIncludes` (`next.config.ts`).
- **Lien et code QR** : `/mon-annee`, le même pour tout le monde, sans aucune donnée ; chacun y
  voit sa propre année. Page d'accueil publique plutôt que redirection : le cookie
  `SameSite=Strict` n'accompagne pas un lien ouvert depuis une autre application ; le bouton
  « Voir mon année » navigue depuis le site, donc avec le cookie. Aperçu de lien générique
  (`opengraph-image.tsx`). Code QR : `uqr` (`QrCode.tsx`, sans hook, aussi dans l'image).
- **Retour après la connexion** : `?suite=` sur la connexion et après une session expirée,
  limité aux pages du récapitulatif (`return-path.ts`) : jamais de redirection vers un autre site.

### Sur la fiche d'une œuvre

Connecté, la fiche `/oeuvre/[id]` indique ce que l'usager a de l'œuvre, une seule mention par ordre de priorité : **en main** (date de retour, retard), **réservée** (prête, en transit, en attente avec le rang dans la file, suspendue ; succursale de retrait), **déjà empruntée** (dernière date, nombre de fois). Lien vers la page de Mon dossier concernée.

- La fiche reste statique et identique pour tous : `WorkStatusBadge` demande l'état après l'affichage à `GET /compte/etat-oeuvre?oeuvre=<id>`, seul chemin où le cookie (`Path=/compte`) est envoyé. Hors connexion, la route répond `{ status: null }` sans requête au portail ; elle ne renvoie que l'état de l'œuvre demandée.
- Lecture : `getAccountLoans` (emprunts, réservations, historique en parallèle, sans couvertures). Un historique illisible ou désactivé ne bloque pas le reste.
- **Cache de 5 minutes** (`loans-cache.ts`) : le dossier, réduit par `indexLoans` (ID des titres, dates, statut et rang des réservations ; pour l'historique, la clé `groupKey` au lieu du titre et de l'auteur), est gardé en mémoire pour passer d'une fiche à l'autre sans relire le portail. Clé : HMAC des cookies du portail avec `LEVIS_SESSION_SECRET` (jamais le jeton lui-même). Oublié à l'entrée dans Mon dossier (`withAccount`), avant et après chaque action, à la déconnexion et à l'expiration. Une lecture du portail commencée avant un oubli n'est pas gardée (`startLoansRead`, `GuardedCache`) : une action faite pendant ce temps dans un autre onglet ne laisse pas l'ancien état 5 minutes. Pas de cache en mode démonstration.
- Limite : mémoire d'une seule instance du serveur (sur `globalThis`, partagée par les routes, les pages et les actions). Sur Vercel, l'oubli ne touche que l'instance qui sert la requête : une autre peut montrer un état vieux d'au plus 5 minutes. Un changement fait hors de LévisBiblio (retour au comptoir, réservation devenue prête) apparaît aussi avec ce délai au plus.
- Correspondance (`work-status.ts`, fonction pure) : emprunts et réservations par `titleId` de n'importe quelle édition. L'historique n'a pas toujours l'ID du titre (`HistoryEntry.titleId`, lu d'un lien s'il y en a un) : à défaut, titre et auteur comparés avec `groupKey` à la clé de regroupement de l'œuvre, demandée au catalogue (`grouping` : `oeuvres.cle_regroupement` dans Postgres), jamais reconstruite du nom affiché (« Antoine de Saint-Exupéry » ne redonne pas le nom de famille « Saint-Exupéry »). Un tome sans auteur ne rejoint l'œuvre que si le catalogue l'y rattacherait : seule œuvre avec auteur de ce tome (`orphanTome`). Une réservation annulée inscrite à l'historique est écartée (`isCancelledHold`).

Hors de portée, volontairement : paiement en ligne, changement de NIP, placer une nouvelle réservation (part d'une fiche du catalogue, protégée par Cloudflare).

## 2. Architecture

```
Navigateur ──(POST /compte/connexion/ouvrir : carte + NIP)──▶ Next.js (serveur)
                                                   │ ouvre la session sur le portail (fetch)
                                                   │ oublie carte et NIP
           ◀── 303 /compte + cookie scellé `lb_dossier` ┘  (cookies du portail + sdcsrf, chiffrés)
Navigateur ── GET /compte/emprunts ──▶ Server Component → withAccount() → LevisClient → cheerio → rendu
Navigateur ── Server Action renewAction(codes-barres) ──▶ portail → relecture → résultat par document
```

- **Aucune BD.** Seul cache serveur : l'état réduit du dossier pour les fiches, 5 minutes en mémoire (voir « Sur la fiche d'une œuvre »). Le seul état durable est le cookie `lb_dossier` : `iron-session` (chiffré + signé), `httpOnly`, `SameSite=Strict`, `Secure` en production, `Path=/compte`, durée 30 min renouvelée à chaque action. Il ne contient ni la carte ni le NIP.
- **Connexion et déconnexion** : envois de formulaire classiques vers des routes (`/compte/connexion/ouvrir`, `/compte/deconnexion`), suivis d'une redirection 303 **relative**. C'est le parcours que reconnaissent les gestionnaires de mots de passe, il marche sans JavaScript, et la déconnexion reçoit toujours le cookie (chemin sous `/compte`) depuis n'importe quelle page. Ne jamais construire une redirection à partir de `request.url` : en dev, elle pointerait vers `localhost`.
- **Lectures** : Server Components + `withAccount()` (`src/lib/account/dal.ts`). Session expirée côté portail → `/compte/expiree`, qui supprime le cookie périmé (une page ne peut pas le faire) puis renvoie à la connexion ; sinon, boucle de redirections.
- **Écritures** : Server Actions (`src/app/compte/actions.ts`), protégées par la vérification d'origine intégrée de Next. Toutes les entrées sont revalidées côté serveur (formats de clés, codes de succursale, dates).
- **Menu de compte** : `GET /compte/session` ne renvoie que le prénom, pour l'en-tête ; le reste du site reste statique.
- **Couvertures et ISBN en deux temps** (`src/lib/account/covers.ts`) : d'abord le catalogue, par le `title_id` de chaque emprunt ou réservation (table `editions`, quelques millisecondes) ; le portail n'est appelé que pour les documents absents du catalogue ou sans couverture (nouveautés), une seule fois, et met 2 à 15 s (l'ISBN n'existe que dans l'adresse de la couverture). Les listes s'affichent en ~0,3 s ; `known` (catalogue) puis `late` (portail) arrivent ensuite (`use()` + `Suspense`, `StreamedCover`, `StreamedIsbn`) et restent en mémoire dans l'onglet (`coverCache.ts`). Un document connu du catalogue n'attend jamais le portail, et un portail trop lent ne fait perdre que les couvertures qu'il devait fournir.
- **Squelettes** : `<SkeletonScope>` affiche le vrai composant en squelette pendant le chargement.
- Tout le code qui touche la session importe `server-only`.

### Fichiers

```
src/lib/levis/                 Accès au portail (serveur seulement)
  config.ts                    URL, User-Agent
  branches.ts                  succursales : codes, adresses, heures, itinéraire (relevé levis.ca)
  errors.ts                    InvalidCredentials, SessionExpired, Upstream, Parse
  tapestry.ts                  encodeTapestry, addPathParams, zones JSON, snapshotForm, CSRF
  client.ts                    LevisClient : jarre de cookies, redirections, délais, sdcsrf
  auth.ts                      login / logout
  account.ts                   lectures + actions (renouveler, réservations, succursale, préférences)
  parsers/*.ts                 HTML → types du domaine (fonctions pures, testées)
src/lib/account/
  session.ts                   cookie scellé
  login.ts                     validation, limite de tentatives, ouverture de session
  dal.ts                       requireAccount, withAccount (avec la page où revenir)
  return-path.ts               pages permises après la connexion (`?suite=`)
  recap.ts                     récapitulatif de l'année (calcul pur)
  work-status.ts                état personnel d'une œuvre sur sa fiche (calcul pur)
  work-status-label.ts         libellés de cet état (partagé client/serveur)
  loans-cache.ts               cet état gardé 5 min en mémoire, par session (HMAC)
  share-image.tsx              image du récapitulatif à partager (next/og)
  demo.ts                      mode démonstration : dossier fictif et actions simulées
  rate-limit.ts                limite des tentatives de connexion
  origin.ts                    contrôle d'origine des formulaires (Sec-Fetch-Site, repli Origin)
  redirect.ts                  redirections 303 relatives
  format.ts                    dates relatives, échéances (partagé client/serveur)
src/app/compte/                pages, actions, chargement, erreurs
src/components/account/        composants UI
src/components/recap/          récapitulatif en mode story, partage, code QR
src/types/account.ts           types du domaine
```

## 3. Protocole du portail (confirmé)

Base : `https://levi.ent.sirsidynix.net/client/fr_CA/accueil`. Seuls les chemins `search/account…` et `search/patronlogin…` sont utilisés ; aucun n'est protégé par Cloudflare. Les chemins de recherche, de fiche et de disponibilité (protégés) ne sont **jamais** appelés.

**Mécanismes communs**

- `sdcsrf` : jeton de session, renvoyé dans le corps et dans l'en-tête `sdcsrf` des requêtes AJAX.
- `t:formdata` : état opaque d'un formulaire ; toujours relire le formulaire juste avant de le soumettre.
- Zones AJAX : `POST {composant}?` avec `t:zoneid=…`, en-têtes `X-Requested-With: XMLHttpRequest`, `X-Prototype-Version: 1.7`. Réponse JSON `{ content, zones, inits }` ; `inits[].evalScript` et `inits[].linkZone` portent les URL d'événements et les zones liées aux formulaires.
- Les zones se chargent directement avec la session : inutile de charger la page `search/account` (~200 Ko) avant.
- Dates affichées `AA-MM-JJ` ; dates saisies (suspension) `yyyy/m/d`. Courriel du profil masqué par Cloudflare (`data-cfemail`, XOR).

**Connexion** : `GET search/patronlogin/…` → `#loginPageForm` → `POST` AJAX avec `j_username`, `j_password`, `t:submit=["submit_0","submit_0"]` → succès : `{"redirectURL": "…redirectafterlogin…"}` ; échec : pas de `redirectURL`. Le portail accepte le numéro de carte ou l'identifiant d'usager alphanumérique.

**Lectures**

| Donnée                   | Composant                                                                   | `t:zoneid`                  | Temps   |
| ------------------------ | --------------------------------------------------------------------------- | --------------------------- | ------- |
| Emprunts                 | `account.accountnonmobile.checkouts.librarycheckoutsaccordion`              | `libraryCheckoutsAccordion` | ~90 ms  |
| Réservations             | `account.accountnonmobile.holds.libraryholdsaccordion`                      | `libraryHoldsAccordion`     | ~80 ms  |
| Historique               | `account.accountnonmobile.checkouts.checkouthistoryajax`                    | `checkoutHistoryAjax`       | ~100 ms |
| Amendes                  | `account.accountnonmobile.fines.paymentserviceajax`                         | `paymentServiceAjax`        | ~70 ms  |
| Couvertures emprunts     | `…checkouts.any:loadcheckoutsextras/ent:$002f$002fSD_ILS$002f0$002fSD_ILS:` | —                           | 2,5–3 s |
| Couvertures réservations | `…holds.any:loadholdsextras/ent:$002f$002fSD_ILS$002f0$002fSD_ILS:`         | —                           | ~5 s    |
| Profil, préférences      | page `search/account`                                                       | —                           | ~700 ms |

Couvertures : `{ array: [{ identifier, image, itemID? }] }`, `identifier` = code-barres (emprunts) ou numéro de réservation. `image` = `…/btlffile/{ISBN}/cover`.

**Actions**

| Action                          | Mécanisme                                                                                                                                                                                                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Renouveler                      | Formulaire de la zone emprunts ; cases nommées par position (`checkbox`, `checkbox_0`…) associées au code-barres sur une liste fraîchement chargée ; `t:submit` + `t:zoneid` (zone liée).                                                                                    |
| Annuler / suspendre / réactiver | Formulaire `HoldsSelectionForm_*` : `myHolds_holdslistnonmobile_action` = `DELETE` / `SUSPEND` / `CANCEL_SUSPEND`, `…_ids` = clés `"<réservation>\|null"` (table fournie par `new HoldsList(…)`), `…_startDate` / `…_endDate` en `yyyy/m/d`.                                 |
| Changer de succursale           | 1) `POST …:editpickuplibraries/…/<clé encodée>` (`t:zoneid=placeHoldZone`) → formulaire ; 2) `POST …placeholdnonmobile:holditems/true/<ids>/<succursales>/<cotes>/<messages>/null` (listes séparées par `\|\|\|`, encodées Tapestry) → `{ reload, messages: { id: html } }`. |
| Préférences                     | Formulaire classique `#preferencesForm` (`defaultLanguage`, `defaultTab`, `pickupLibrary`, `showCheckoutHistory`, `updatePrefs`).                                                                                                                                            |

Après chaque action, la liste est relue et le résultat de chaque document est déduit de l'état réel (date de retour, présence, statut, succursale) plutôt que du texte du portail.

**Succursales** : AMF Anne-Marie-Filteau (St-Nicolas) · AR Albert-Rousseau (St-Étienne de Lauzon) · CV Croque-Volumes (St-Rédempteur) · FM Francine-McKenzie (St-Jean-Chrysostome) · JG Jean-Gosselin (Charny) · LC La Clé (Breakeyville) · LP La Pintellect (Pintendre) · LV Lauréat-Vallière (St-Romuald) · SD Saint-David - Lévis · PGR Pierre-Georges-Roy (Lévis).

## 4. Sécurité et vie privée

- [x] Carte et NIP uniquement dans un POST vers `/compte/connexion/ouvrir`, gardés en mémoire le temps de la connexion, jamais journalisés. Après une erreur, la carte est préremplie via un cookie `httpOnly` de 2 min, jamais dans l'URL.
- [x] Contrôle d'origine des formulaires : `Sec-Fetch-Site: same-origin` exigé ; repli sur `Origin` quand l'en-tête est absent (HTTP local) ; `Origin: null` refusé dans le repli.
- [x] Cookie scellé `httpOnly; SameSite=Strict; Path=/compte`, clé `LEVIS_SESSION_SECRET` (≥ 32 caractères).
- [x] Limite de tentatives : 5 par carte (hachée) et 10 par IP sur 15 min, en mémoire par instance.
- [x] Déconnexion : fermeture de la session du portail + destruction du cookie.
- [x] `/compte/*` : `Cache-Control: private, no-store`, `X-Robots-Tag: noindex`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`.
- [x] Fixtures de test synthétiques : aucune donnée personnelle dans le dépôt.
- [x] User-Agent honnête (`LevisBiblio/1.0`), accepté par le portail.
- [ ] Production : règle de limitation du pare-feu Vercel sur `/compte/connexion` (la limite en mémoire ne couvre pas plusieurs instances).
- [ ] Usage public : politique de confidentialité, personne responsable (Loi 25), **accord de la Ville**.

## 5. Configuration

| Variable                                    | Rôle                                                                                                                                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LEVIS_SESSION_SECRET`                      | Obligatoire. Clé du cookie scellé (voir `.env.example`).                                                                                                                         |
| `LEVIS_USER_AGENT`                          | Optionnel. Remplace le User-Agent envoyé au portail.                                                                                                                             |
| `MON_COMPTE_LEVIS`, `MON_COMPTE_LEVIS_PASS` | Développement seulement : compte pour `npm run test:live`.                                                                                                                       |
| `LEVIS_DEMO`                                | Optionnel. `1` : mode démonstration (voir ci-dessous).                                                                                                                           |
| `LEVIS_BANNIERE_DEMO`                       | Optionnel. `1` : pastille « Démo » dans l'en-tête, sans activer le mode démonstration de Mon dossier. La connexion propose aussi le dossier fictif, en option (voir ci-dessous). |

### Mode démonstration (`LEVIS_DEMO=1`)

Le portail de la Ville refuse les requêtes venant de Vercel : en production, Mon dossier tourne donc en mode démonstration. Il sert aussi aux captures d'écran.

- La page de connexion remplace la carte et le NIP par un bouton « Explorer le dossier de démonstration ». **Aucune requête n'est envoyée au portail.**
- Le dossier fictif (`src/lib/account/demo.ts`) : 5 emprunts, 7 réservations (une prête à récupérer, une en transit), un historique et un profil inventé. Les dates sont calculées à partir d'aujourd'hui.
- Les actions (renouveler, annuler, suspendre, réactiver, changer de succursale, préférences) fonctionnent. Leurs effets sont gardés dans le cookie de session : chaque visiteur a sa propre démo, remise à zéro à la déconnexion.
- Les couvertures sont servies depuis `public/maquette/couvertures/` : rien ne vient du portail.
- Un bandeau « Démonstration : dossier fictif » s'affiche en haut de chaque page du dossier.

Avec la seule pastille (`LEVIS_BANNIERE_DEMO=1`, sans `LEVIS_DEMO`), la page de connexion garde le vrai formulaire (carte et NIP) et propose en dessous « Explorer le dossier de démonstration ». Ce bouton ouvre le même dossier fictif, sans requête au portail ; seule une vraie session déjà ouverte dans un autre onglet est d'abord fermée. Le cookie ne porte jamais les deux sessions à la fois : ouvrir l'une efface l'autre. Sans aucune des deux variables, l'option n'est pas affichée et la route de connexion la refuse avec un message dédié, sans tenter de vraie connexion.

## 6. Tests

- `npm run test:unit` : parseurs, utilitaires Tapestry, formats, limite de tentatives (fixtures synthétiques).
- `npm run test:live` : contre le vrai portail, **lecture seule** (connexion, emprunts, réservations, historique, amendes, profil, refus d'une carte fictive). À lancer après une mise à jour du portail pour détecter un changement de structure. Jamais en CI.

## 7. À valider

| Point                                                                                   | Comment                                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Renouvellement réel (succès, refus pour réservation d'un autre usager, limite atteinte) | Renouveler un document admissible depuis l'interface                           |
| Suspendre puis réactiver une réservation                                                | Suspendre quelques jours, puis réactiver                                       |
| Changer de succursale                                                                   | Changer, vérifier, remettre la succursale d'origine                            |
| Annuler une réservation                                                                 | Sur une réservation dont on n'a plus besoin                                    |
| Statuts rares (en transit, prête, suspendue) et leur libellé exact                      | Observer au fil du temps ; ajuster `holdStatusFrom`                            |
| L'historique porte-t-il un lien vers la fiche (`titleId`) ?                             | Lire la zone `checkoutHistoryAjax` ; sinon, correspondance par titre et auteur |
| Durée de session du portail                                                             | Laisser la session inactive et observer l'expiration                           |
| Session et adresses IP variables de Vercel                                              | Premier déploiement                                                            |

## 8. Pour la Ville

La démonstration se fait avec un compte réel. Pour une ouverture au public, l'idéal est une authentification officielle (connexion via la Ville ou jeton d'usager des services web Symphony) : l'application ne verrait alors jamais le NIP, et les appels passeraient par une API stable plutôt que par le HTML du portail.
