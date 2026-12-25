# levis-biblio

## 0.12.2

Mise en production : 2026-12-25

### Correctifs

- Renouveler plusieurs emprunts est plus clair : dès qu’un document est coché, un seul bouton renouvelle toute la sélection, et il reste visible au bas de l’écran, sur téléphone comme sur ordinateur.
- Si la bibliothèque ne confirme pas un renouvellement, le message invite à vérifier les dates de retour avant de réessayer, pour éviter de renouveler deux fois.

## 0.12.1

Mise en production : 2026-11-21

### Correctifs

- Mise à jour de sécurité du moteur du site et de ses composants : correctifs de failles touchant le cache des pages, l'optimisation des images et la protection des témoins de connexion.

## 0.12.0

Mise en production : 2026-11-08

### Nouveautés

- Une musique accompagne le récapitulatif. Elle démarre seulement quand vous touchez « C’est parti », suit les pauses du récit, baisse sur l’écran de partage et se coupe d’un bouton toujours visible ; le navigateur retient votre choix.
- Partagez votre année : une image façon affiche, au format story, que vous voyez en aperçu avant de l’envoyer à vos amis. Elle ne montre que des chiffres, à moins de choisir d’y ajouter votre plume et votre série. Un lien et un code QR permettent à chacun de découvrir sa propre année.
- Nouveau récapitulatif « Votre année à la bibliothèque » dans Mon dossier, à faire défiler comme une story. Il s’ouvre sur une mise en scène animée (vos couvertures de l’année, votre prénom, l’année qui tourne comme une machine à sous), puis présente un écran par statistique : documents empruntés et comparaison avec l’année précédente, mois le plus occupé, plume et série de l’année avec le prochain tome à emprunter, rythme, régularité et votre profil de lecture. L’année va du 1er novembre au 31 octobre : le récapitulatif ouvre le 15 novembre et ses chiffres ne bougent plus ensuite. Il s’affiche aussi bien sur téléphone que sur tablette et ordinateur, et s’essaie avec le dossier de démonstration.
- Le numéro de version de l’application s’affiche dans le pied de page, et une nouvelle page « Nouveautés » (accessible aussi en touchant la pastille « Bêta ») présente les changements de chaque version avec sa date de mise en production. Elle explique aussi comment signaler un problème ou suggérer une idée sur GitHub.

### Correctifs

- Après la connexion, ou une session expirée, vous revenez sur le récapitulatif de l’année si c’est lui que vous vouliez ouvrir, au lieu du sommaire.
- Mon dossier : quand le portail des bibliothèques ne répond pas, le bouton « Réessayer » relit vraiment le portail, au lieu de réafficher le même message.

## 0.11.0

Mise en production : 2026-11-07

### Nouveautés

- Recherche ciblée : des puces « Tout · Titre · Auteur · Série · ISBN » limitent la recherche à un champ, sur la page de résultats et dans la recherche flottante. Le choix reste dans le lien, et une recherche sans résultat propose de chercher partout.

### Correctifs

- Le message « Vous explorez une démo » se ferme après 10 secondes au lieu de 20.
- Page de résultats : changer de champ relance la recherche avec le texte tapé dans la barre, même pas encore envoyé. Sans texte, le champ choisi s’applique à la prochaine recherche.
- La recherche flottante repart de « Tout » sur une autre page, au lieu de garder le champ d’une recherche précédente.
- Sur téléphone et tablette, toucher la barre de la page de résultats ouvre la recherche flottante, comme sur l’accueil : les suggestions restent visibles au-dessus du clavier.
- Recherche dans les titres : une faute de frappe propose de nouveau les titres approchants au lieu de n’afficher aucun résultat.
- Le titre de l’onglet indique le champ cherché, par exemple « oda parmi les auteurs ».

## 0.10.0

Mise en production : 2026-11-01

### Nouveautés

- Quand la pastille « Démo » est affichée sans le mode démonstration, la page de connexion propose aussi d'explorer un dossier fictif, sous le formulaire habituel : on peut essayer Mon dossier sans carte, sans que rien ne soit envoyé aux bibliothèques.

### Correctifs

- Le bouton « Explorer le dossier de démonstration » proposé sous le formulaire de connexion est plus lisible en thème clair.
- Si le dossier de démonstration n'est plus offert alors que la page de connexion était déjà ouverte, un message l'explique clairement au lieu de demander un numéro de carte.
- Se connecter avec sa carte après avoir ouvert le dossier de démonstration affiche bien son vrai dossier, et un renouvellement ne peut plus être annoncé réussi sans être envoyé à la bibliothèque. Ouvrir le dossier de démonstration ferme aussi une vraie session restée ouverte dans un autre onglet.

## 0.9.0

Mise en production : 2026-10-29

### Nouveautés

- Mon dossier : les couvertures et les ISBN des emprunts et des réservations s'affichent presque aussitôt, tirés du catalogue. Seuls les documents trop récents pour y figurer attendent encore le portail de la Ville.
- Les nouveautés de votre dossier absentes du catalogue y sont ajoutées : la prochaine fois, leur couverture s'affiche aussitôt, et tout le monde peut les trouver dans la recherche.

### Correctifs

- La page d'accueil est préparée à la visite plutôt qu'au déploiement : elle suit les ajouts au catalogue, et une base lente ne bloque plus la mise en ligne.
- Page « Confidentialité » : votre navigateur ne contacte plus le portail de la Ville pour afficher les couvertures.
- Page « Confidentialité » : explique l'ajout au catalogue des nouveautés de Mon dossier, sans lien avec l'usager.
- Les couvertures s'affichent plus vite et pèsent beaucoup moins sur mobile : elles sont réduites à la taille de l'écran, converties dans un format moderne et gardées en cache.
- Mon dossier : les couvertures ne se font plus attendre quand le catalogue tarde à répondre, et l'ISBN s'affiche aussi pour un document dont la copie du catalogue n'en a pas.
- Le site demande aux moteurs de recherche de ne pas le parcourir pour l'instant, le temps d'obtenir l'accord de la Ville.

## 0.8.0

Mise en production : 2026-10-29

### Nouveautés

- Nouvelle page « Confidentialité », accessible depuis le pied de page : ce que le site fait (et ne fait pas) de vos renseignements, les deux cookies de « Mon dossier », et qui détient vos données.

## 0.7.1

Mise en production : 2026-10-28

### Correctifs

- La pastille « Démo » peut rester affichée même quand Mon dossier se connecte au vrai portail des bibliothèques.

## 0.7.0

Mise en production : 2026-10-27

### Nouveautés

- La recherche interroge la base du catalogue : elle porte sur tous les documents, répond dès la première visite, et les auteurs écrits de plusieurs façons (« Greg » et « Michel Greg ») sont réunis.
- Une faute de frappe ne mène plus à une page vide : sans résultat exact, la recherche propose les titres les plus proches (« harry poter » trouve Harry Potter).

### Correctifs

- Les titres et les auteurs aux lettres particulières (« Guðmundsson », « Vardø », « Hałasa ») se trouvent en tapant leur forme courante (« gudmundsson », « vardo »).
- Plus de livres sont rattachés à leur série : les tomes notés « [2] », « : 3 », « tome 4 » ou « ! 15 » dans le catalogue sont maintenant reconnus, et des tomes qui étaient confondus en une seule œuvre sont séparés.

## 0.6.1

Mise en production : 2026-10-23

### Correctifs

- Notifications : le thème sombre vient du CSS. La notification du mode démonstration s’affiche bien au premier chargement, et sombre dès ce moment.
- Notification du mode démonstration : message reformulé, plus positif sur la démarche avec la Ville de Lévis.

## 0.6.0

Mise en production : 2026-10-22

### Nouveautés

- La loupe de l’en-tête ouvre la recherche dans un panneau flottant, prêt à écrire, depuis n’importe quelle page. Sur téléphone et tablette, la barre de l’accueil l’ouvre aussi, et le texte saisi est conservé quand on le referme.

  <img src="https://raw.githubusercontent.com/poupouproject/levis-biblio/main/docs/nouveautes/recherche-flottante-mobile.png" alt="Recherche flottante sur téléphone : le champ en haut de l’écran, les suggestions en dessous" width="300"> <img src="https://raw.githubusercontent.com/poupouproject/levis-biblio/main/docs/nouveautes/recherche-flottante-ordinateur.png" alt="Recherche flottante sur ordinateur : un panneau centré au-dessus de la page" width="600">

### Correctifs

- Sur téléphone et tablette, le clavier ne cache plus les suggestions de recherche : le champ remonte sous l’en-tête et la liste s’ajuste à la partie visible de l’écran.

## 0.5.0

Mise en production : 2026-10-22

### Nouveautés

- En-tête : pastille « Bêta » à côté du nom du site, et pastille « Démo » lorsque le mode démonstration est activé.
- Mode démonstration : une notification de 20 s explique, au premier chargement et à chaque clic sur la pastille « Démo », que les données sont fictives en attendant les autorisations de la Ville, et invite à contribuer sur GitHub.

### Correctifs

- Icône du site : le livre doré de l’en-tête remplace l’icône par défaut de Next.js.
- Pastille « Démo » : un point animé rappelle qu’on est en démonstration, même si la notification a été fermée (immobile si les animations sont réduites).
- Notifications : plus larges sur ordinateur, et message du mode démonstration plus compact sur mobile.
- Notification du mode démonstration : elle respecte le thème sombre dès le premier chargement.

## 0.4.0

Mise en production : 2026-10-22

### Nouveautés

- Fiche d'une œuvre : le résumé du livre s'affiche quand Google Livres en a un, avec un lien vers sa fiche Google Livres.

### Correctifs

- Sécurité : Next.js passe à la version 16.4.2, qui corrige une vulnérabilité critique.
- Fiche d'une œuvre : le résumé du livre s'affiche plus souvent et plus vite (accents et guillemets bien rendus, éditions essayées en parallèle, long résumé replié sous « Lire la suite »).

## 0.3.0

Mise en production : 2026-10-21

### Nouveautés

- Mon dossier : le résultat des actions s'affiche en notifications (10 secondes, avec une barre de temps restant, en pause au survol). Pour un résultat mixte, une notification pour les documents renouvelés et une pour les refus, avec leur motif et la date de retour. Renouveler un emprunt ou modifier une réservation n'affiche plus « session expirée » à tort.

## 0.2.0

Mise en production : 2026-10-21

### Nouveautés

- Recherche dans le catalogue et nouvelle page d'accueil : suggestions dès la saisie (séries, auteurs, œuvres), éditions regroupées en œuvres, séries réunies tome par tome, filtres par type, année, disponibilité et succursale, fiches d'œuvre et de série. Disponibilités simulées en attendant l'accès officiel.

## 0.1.1

Mise en production : 2026-10-20

### Correctifs

- Versions numérotées, journal des changements et releases GitHub publiées à chaque fusion.
