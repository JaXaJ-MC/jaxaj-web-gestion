# Gestion JaXaJ MC

L'interface web de l'outil de gestion du club JaXaJ MC : une seule application React, pensée d'abord pour le smartphone (accueil d'un événement, tenue de la caisse d'une soirée) et utilisable sur ordinateur. Elle ne contient aucune règle métier ni aucune donnée : elle affiche et modifie ce que lui servent les API des autres applications (comptes, membres, événements, caisse), qui décident de tout et refusent ce qui n'est pas permis.

## Principes

- **Une seule interface pour toutes les applications.** Chaque application du club (membres, événements, caisse) a son API et ses règles dans son propre dépôt ; leurs écrans sont ici, sous une même barre du haut, un même thème et une même connexion.
- **Même origine que les API.** L'interface et les API sont servies par le même nom de domaine, ce qui évite le CORS et permet le cookie de renouvellement. Les chemins `/comptes/…` (appli des comptes), `/membres/api`, `/evenements/api`, `/evenements/public` et `/caisse/api` vont aux applications PHP ; tout le reste, y compris `/membres/…`, `/evenements/…` et `/caisse/…`, est une page de cette interface.
- **Connexion par jeton.** On se connecte avec un compte de l'appli comptes. Le JWT d'accès (15 minutes) reste en mémoire, jamais dans le stockage du navigateur ; le jeton de renouvellement est un cookie `HttpOnly` posé par l'appli comptes, que le JavaScript ne peut pas lire. Recharger la page reprend la session grâce à ce cookie.
- **Les droits viennent du jeton.** Ils sont lus une fois, à la connexion : après un changement de droits, il faut se déconnecter puis se reconnecter. Ils déterminent les applications visibles et les boutons affichés, mais seul le serveur fait foi : un bouton masqué n'est pas une protection (voir plus bas).
- **L'accueil dépend des droits.** `/` montre le choix des applications ouvertes au compte (une tuile chacune) ; si le compte n'en a qu'une, il y est redirigé directement. Un droit `membres:…`, `evenements:…` ou `caisse:…` ouvre l'application correspondante. Le logo de la barre ramène à la racine de l'application en cours, et le menu à neuf points permet de changer d'application.

Navigation : de l'accueil aux pages de chaque application, avec les anciennes adresses qui redirigent.

```mermaid
flowchart TD
    visite["Visite d'une adresse"] --> connecte{"Connecté ?"}
    connecte -- non --> connexion["/connexion"]
    connexion -- "connexion réussie" --> accueil
    connecte -- oui --> droit{"Au moins un droit membres, evenements ou caisse ?"}
    droit -- non --> refus["Message : aucun droit sur les applications"]
    droit -- oui --> accueil["/ : accueil"]
    accueil --> combien{"Applications ouvertes au compte"}
    combien -- "une seule" --> direct["Redirection directe vers cette application"]
    combien -- "plusieurs" --> choix["Choix : une tuile par application"]
    combien -- "aucune" --> vide["Message : aucune application"]
    choix --> membres
    choix --> evenements
    choix --> caisse
    direct --> membres
    direct --> evenements
    direct --> caisse

    subgraph M["Membres"]
        membres["/membres : liste et recherche"] --> fiche["/membres/personnes/:id : fiche"]
        membres --> nouvelle["/membres/personnes/nouvelle"]
        fiche --> modifier["…/:id/modifier"]
        fiche --> adhesion["…/:id/adhesion"]
        membres -. "membres:admin" .-> admin["/membres/tarifs, /groupes, /doublons, /organisations"]
    end
    subgraph E["Événements"]
        evenements["/evenements : onglets Événements, Calendriers, Lieux"]
    end
    subgraph C["Caisse"]
        caisse["/caisse puis /caisse/:chapitre et ses écrans"]
        tableau["Tableau de bord"]
    end

    ancien["Anciennes adresses : /liste, /agenda, /personnes/…, /tarifs, /groupes, /doublons, /organisations"] -. "redirigées" .-> membres
    ancien -. "/agenda" .-> evenements
    inconnue["Adresse inconnue"] -.-> accueil
```

Le logo de la barre ramène à la racine de l'application en cours, et le menu à neuf points (`Applications`) à la liste des applications du compte.

## Les applications et leurs écrans

### Connexion

Adresse e-mail et mot de passe d'un compte de l'appli comptes. Les comptes se créent depuis la fiche d'une personne (« Transformer en compte »), qui envoie une invitation par e-mail.

### Membres (`/membres`)

Réservée aux comptes qui ont un droit `membres:…`. Les règles métier (cotisations, tarifs, droits) sont documentées dans `jaxaj-api-membres/docs/`.

- **Liste** (`/membres`) : toutes les personnes visibles, avec l'état de la cotisation du mois (flèches pour un mois passé, « Payé en <mois> »). Une barre de recherche à pastilles : le texte cherche dans le nom, le prénom et le surnom (sans accents ni majuscules, surligné) ; les pastilles filtrent par type de fiche, sous-type, « descend de » (toute la descendance d'un club ou d'une association dans l'arbre), groupe (une alliance), état, association, niveau ou rôle. Un menu « Trier par ». Les fiches incomplètes portent un anneau de complétude, les fiches « partis ou dissous » sont à part.
- **Fiche** (`/membres/personnes/:id`) : pour un club ou une association, son sous-type, de qui elle dépend et ce qui dépend d'elle ; pour une personne, sa famille (liens vers un membre) et ses appartenances à des groupes ; coordonnées (si le droit de voir le détail), temps de full patch et anniversaire, adhésions (changer de niveau, clore, corriger les dates et l'exemption), rôles (attribuer, fin de mandat, corriger), cotisations regroupées par année avec le dû, le réglé et le reste, accès du jour, compte de connexion, **caisse** (administrateurs de la caisse : pour chaque chapitre dont on est administrateur, le crédit de la personne, sa note en cours et ses réglages : autoriser, refuser, règle par défaut, seuil de rappel), et **traçabilité**.
- **Traçabilité d'une fiche** : ce que la personne a fait dans les applications (ouvrir une caisse, noter une consommation, saisir une adhésion…) et ce qui la concerne (qui a créé sa fiche, qui lui a noté une consommation…), du plus récent au plus ancien. Les 20 derniers s'affichent, « Afficher plus » en ajoute 20, « Afficher tout » les charge tous ; un filtre par application (Toutes, Membres, Caisse) apparaît quand on est administrateur de plusieurs. Chaque application répond pour elle-même (`/api/personnes/{id}/activite`) et l'interface fusionne et trie : voir `src/composants/BlocTracabilite.tsx`.
- **Création et modification d'une fiche** (`/membres/personnes/nouvelle`, `…/:id/modifier`) : type (personne, artiste ou groupe, club ou association), statut « nous a quittés » / « n'existe plus », avertissement si une fiche porte déjà ce nom, couleurs d'une structure ; nouvelle adhésion (`…/:id/adhesion`), avec les catégories de l'association choisie.
- **Compte de connexion** (dans la fiche) : « Transformer en compte », « Modifier les droits » (y compris ceux de la caisse, avec un chapitre), « Renvoyer l'invitation », « Désactiver ».
- **Administration** (`membres:admin`) : **Organisations** (de qui dépendent la mère, les chapitres et Productions, leurs couleurs), **Tarifs** (par catégorie, association et type de fiche), **Groupes** (alliances de clubs, avec leurs membres et leurs dates), **Doublons** (une pastille dans le menu donne le nombre de groupes à examiner ; fusion des fiches en double).

### Événements (`/evenements`)

Réservée à `evenements:admin`. Trois onglets : **Événements** (uniques ou séries, triés par prochaine date, avec règle de récurrence en français, exceptions d'une occurrence, niveau d'accès, lieu, catégorie, lien d'inscription), **Calendriers** (des filtres enregistrés par organisateurs, groupes, sous-types, catégories et niveau, publics ou réservés par lien secret, avec l'image du calendrier annuel) et **Lieux** (recherche Google Maps, on ne garde que l'identifiant du lieu).

### Caisse (`/caisse`)

Pour les comptes qui ont `caisse:tenir` ou `caisse:admin`, éventuellement limités à un chapitre. Conçue pour le téléphone : grandes touches, une action par écran. L'état de la caisse vient du serveur et non du chemin suivi : on peut recharger la page ou changer de téléphone, on retombe sur le bon écran. Détail des règles dans `jaxaj-api-caisse/README.md`.

- **Entrée** (`/caisse`) : une personne qui ne tient qu'un chapitre va directement à l'écran 1 de ce chapitre. Qui en tient plusieurs (l'administration) voit une carte par chapitre (caisse ouverte ou fermée, notes en cours) et les dernières soirées.
- **Écran 1, accueil du chapitre** (`/caisse/:chapitre`) : la dernière fermeture (ce qu'il doit y avoir en caisse), les notes en cours, et un seul gros bouton : « Ouvrir la caisse », ou « Reprendre la soirée » si une caisse est ouverte. Après une fermeture, le résultat de la soirée. Pour l'administration : le lien « Tableau de bord » et la section « Caisses supplémentaires » (bar, entrée, merch : ouvrir, fermer).
- **Écran 2, ouverture** (`…/ouverture`) : comptage du fonds de caisse, billet par billet et pièce par pièce (de 50 € à 10 centimes ; les autres coupures s'ajoutent d'un bouton, et sont proposées d'emblée si le dernier comptage en avait). Il part de la dernière fermeture et affiche l'écart en direct.
- **Actualisation automatique** : les applications installées en plein écran n'ont ni barre d'adresse ni geste pour recharger, donc l'écran de la soirée (la liste et la fiche d'une note) se rafraîchit seul toutes les 15 secondes tant qu'il est affiché, et dès qu'on le rouvre ou que la tablette se réveille (`pages/caisse/useActualisation.ts`). Un bouton ⟳ dans l'en-tête force l'actualisation. Les droits du jeton, eux, ne se renouvellent que toutes les 15 minutes ou à la reconnexion.
- **Écran 3, la soirée** (`…/soiree`) : les notes à crédit du chapitre. Chaque personne a une ligne avec **+2,50 €**, **+5 €** et **Payer** (la totalité ou une partie) ; rouge au-dessus de son seuil de rappel (45 € par défaut), jaune à partir de 80 % de ce seuil. Une alerte s'affiche à chaque ajout qui dépasse le seuil, sans rien bloquer. Toucher le nom ouvre la fiche de la note (historique, annulation d'une ligne, décisions de l'administration : autoriser, refuser, seuil de rappel). Le bouton « Clôturer » mène au comptage de fin. Sans caisse ouverte, l'écran n'est qu'une consultation.
- **Écran 4, clôture** (`…/cloture`) : comptage de fin, qui part du fonds d'ouverture (on n'ajuste qu'avec + et −), avec le poids des notes de la soirée ; une confirmation est demandée si la soirée n'a rien rapporté. Retour à l'écran 1.
- **Tableau de bord** (`/caisse/tableau-de-bord`, administration) : recettes, moyenne et meilleure soirée au total et par chapitre, recettes mois par mois, et pour les notes la dette du jour, le consommé et le réglé sur la période, l'évolution fin de mois, et les plus grosses notes avec leur ancienneté.

Parcours de la caisse, de l'entrée aux quatre écrans.

```mermaid
flowchart TD
    entree["/caisse"] --> nb{"Chapitres dont le compte tient la caisse"}
    nb -- "un seul (administrateur ou non)" --> e1
    nb -- "plusieurs" --> hub["Hub : une carte par chapitre et les dernières soirées"]
    hub --> e1["Écran 1 : accueil du chapitre, dernière fermeture, notes en cours"]
    e1 --> ouverte{"Une caisse normale est ouverte ?"}
    ouverte -- non --> bo["Bouton : Ouvrir la caisse"]
    ouverte -- oui --> br["Bouton : Reprendre la soirée"]
    bo --> e2["Écran 2 : comptage du fonds de caisse"]
    e2 -. "caisse déjà ouverte" .-> e3
    e2 -- "Ouvrir" --> e3["Écran 3 : notes, +2,50 €, +5 €, Payer"]
    br --> e3
    e1 -- "Voir les notes" --> e3
    e3 -- "Clôturer, après confirmation" --> e4["Écran 4 : comptage de fin"]
    e4 -. "aucune caisse ouverte" .-> e1
    e4 -- "Fermer la fenêtre" --> e3
    e4 -- "Fermer" --> e1

    e1 -- "caisse:admin" --> tdb["Tableau de bord"]
    tdb -- "Retour à la caisse" --> entree
    e1 -- "caisse:admin" --> sup["Caisses supplémentaires : bar, entrée, merch"]
    sup -- "Notes" --> e3
```

Sans caisse ouverte, l'écran 3 ne sert qu'à consulter les notes. Les caisses supplémentaires ont leur propre comptage (même écran de comptage) ; leurs notes se rattachent à la caisse choisie sur l'écran 3.

## Tablette de caisse (applications installables)

L'interface est installable comme une application, en plein écran, sans barre d'adresse. Il y en a trois, chacune avec son nom, son icône ronde et son point de départ : **Gestion JaXaJ** (`/`, logo noir), **Caisse JaXaJ** (`/caisse`, rond rouge) et **Membres JaXaJ** (`/membres`, rond vert). Les manifestes sont dans `public/` (`manifest.webmanifest`, `manifest-caisse.webmanifest`, `manifest-membres.webmanifest`) ; un petit script de `index.html` choisit le bon d'après l'adresse de la page ouverte. Pour installer : ouvrir `/caisse`, `/membres` ou `/` dans Chrome, puis menu ⋮ › « Installer l'application ». Chrome met quelques secondes à préparer la fenêtre : attendre que « Installer » soit actif.

Sur la tablette de la caisse (Samsung Galaxy Tab A SM-T555, Android 7.1, Chrome 109 figé) : les trois applications sont rangées dans la barre du bas, dans l'ordre Caisse, Membres, Gestion ; les écrans de la caisse sont conçus pour le portrait comme pour le paysage (deux colonnes à partir de 900 px de large) ; l'écran reste allumé sur secteur, les animations sont à 0,5x et les sons des touches sont coupés. Une ROM plus récente a été envisagée puis abandonnée (Chrome 109 suffit, les ROM non officielles sont trop risquées pour une caisse).

Les icônes doivent avoir des **coins transparents** (un PNG tiré de `qlmanage` a des coins blancs) et pas de version « masque » : le lanceur de la tablette les carre avec un liseré blanc. Après un changement de manifeste ou d'icône, supprimer l'icône de la tablette et la réinstaller.

## La barre de recherche des membres

Les pastilles d'un même type s'ajoutent (OU), les types se combinent (ET) : « Béarn, Euskadi, Full patch, Observateur » donne les full patch et observateurs des deux chapitres, sur une même adhésion du mois. Un rôle avec une association veut dire « ce rôle dans cette association ». Les pastilles, le texte, le tri et le mois restent dans l'adresse de la page, qui se partage ou se met en favori ; le filtre est un confort, pas un contrôle d'accès. Code : `src/filtres.ts` (règle de filtrage), `src/pages/Recherche.tsx`.

Tri par défaut : le bureau (président, vice-président, trésorier… selon le rôle le plus élevé tenu), puis les niveaux dans l'ordre des catégories (full patch d'abord), puis les fiches sans adhésion en cours ; alphabétique dans chaque groupe. En recherche, la pertinence passe d'abord : un nom, prénom ou surnom qui commence par le mot cherché avant une correspondance au milieu. Autres tris : nom, surnom, ancienneté full patch, fiches à compléter, dernière cotisation. Code : `src/tri.ts`.

## Temps de full patch

Calculé dans `src/fullPatch.ts` d'après les adhésions de catégorie full patch, toutes associations confondues. Celles qui se suivent ou se recouvrent sont fusionnées (un passage de la mère à un chapitre ne coupe pas le compteur) ; une interruption s'additionne. Le premier passage donne l'anniversaire, rappelé dans la liste le mois où il tombe.

## Droits : ce que l'interface masque, et ce qu'elle ne garantit pas

Chaque bouton d'écriture suit la capacité qui lui correspond (`peut('inscription' | 'historique' | 'tresorerie', association)` et `aLeDroit(application, rôle…)` dans `src/api/client.ts`) : nouvelle fiche et adhésion pour l'inscription, corrections, rôles et calcul pour l'historique, « Payé » pour la trésorerie, tenir ou administrer une caisse pour la caisse. C'est du confort : le serveur refuse de toute façon ce que le compte n'a pas le droit de faire, et n'envoie que ce qu'il peut voir. Les droits sont de la forme `application:rôle` ou `application:rôle:périmètre` (le périmètre est l'identifiant d'une association ou d'un chapitre). Voir `jaxaj-api-membres/docs/droits.md` et `jaxaj-api-caisse/README.md`.

Des droits aux applications visibles : le jeton porte une liste de droits `application:rôle[:périmètre]`, et l'interface en déduit les applications et les boutons.

```mermaid
flowchart LR
    jeton["Jeton : liste de droits<br/>application:rôle ou application:rôle:périmètre"]
    jeton -- "membres:…" --> tm["Tuile Membres"]
    jeton -- "evenements:…" --> te["Tuile Événements"]
    jeton -- "caisse:…" --> tc["Tuile Caisse"]
    jeton -- "comptes:admin" --> cp["Gérer les comptes, depuis une fiche"]

    tm --> m1["membres:accueil : accueil des événements"]
    tm --> m2["membres:inscription : nouvelles fiches et adhésions"]
    tm --> m3["membres:historique : corriger adhésions et rôles, calculer les cotisations"]
    tm --> m4["membres:tresorerie : encaisser"]
    tm --> m5["membres:gestion : inscription, historique et trésorerie"]
    tm --> m6["membres:admin : tout, dont Tarifs, Groupes, Doublons, Organisations"]

    te --> e1["evenements:admin : tous les droits (écran Événements)"]

    tc --> c1["caisse:tenir : ouvrir et fermer la caisse de son chapitre, notes"]
    tc --> c2["caisse:admin : en plus caisses supplémentaires, décisions sur les notes, corrections, tableau de bord"]
```

Un périmètre limite le droit à une association ou à un chapitre (son identifiant) ; sans périmètre, le droit vaut partout. Ce schéma décrit ce que l'interface affiche : le serveur applique les droits de son côté.

## Limites

- Aucune règle métier côté interface : tout calcul qui compte (cotisations, soldes de notes, droits) est fait par les API. Ne rien y dupliquer.
- Pas de mode hors ligne : la caisse demande du réseau (les comptages et les notes sont enregistrés sur le serveur au moment de la saisie).
- Les droits ne se rafraîchissent qu'à la connexion.
- Thème sombre uniquement ; mode clair seulement s'il y a une demande.
- Pas d'emblèmes de chapitre pour l'instant (voir « Logo et icônes »).
- La caisse ne connaît que les comptages et les notes à crédit : les ventes au comptant ne sont pas saisies.

## Paramétrer et étendre

- **Ajouter une application** : une entrée dans `APPLICATIONS` de `src/applications.tsx` (clé = préfixe des droits, nom, description, chemin, icône, couleur de la tuile) ; ses routes dans `src/App.tsx`, sous `<Cadre />` ; sa clé dans le type `Application` et la liste des droits qui ouvrent l'interface (`Protege` dans `src/App.tsx`) ; l'API dans `src/api/` (`api('<application>', '/api/…')`) ; une règle de proxy dans `vite.config.ts` pour `^/<application>/api`. Côté serveur : un bloc nginx `<application>/api` (dépôt `jaxaj-infra`). Le menu et l'accueil se mettent à jour tout seuls.
- **Droits proposés dans « Modifier les droits »** : la liste `ROLES_COMPTE` de `src/composants/BlocCompte.tsx` (`perimetre: true` = on peut limiter à des associations ou chapitres).
- **Variables** : `COMPTES_URL`, `MEMBRES_URL`, `EVENEMENTS_URL`, `CAISSE_URL` changent l'adresse des API relayées par Vite en développement (par défaut `http://127.0.0.1:8000` à `8003`).
- **Titre de l'onglet** : `useTitre('Ma page')` (`src/titre.ts`) à poser dans chaque page.

## Développement

Node 24 (`nvm use 24` ; le Node par défaut de certains postes est trop ancien). Les API tournent en local, par exemple avec le serveur intégré de PHP, dans chaque dépôt :

```sh
# appli comptes (COOKIE_CHEMIN=/comptes/api/connexion, URL_PUBLIQUE=http://localhost:5173/comptes)
php -S 127.0.0.1:8000 -t ../jaxaj-api-comptes/public
# API membres, avec JWT_PUBLIC_KEY = clé publique de l'appli comptes
php -S 127.0.0.1:8001 -t ../jaxaj-api-membres/api/public
# API événements
php -S 127.0.0.1:8002 -t ../jaxaj-api-evenements/api/public
# API caisse
php -S 127.0.0.1:8003 -t ../jaxaj-api-caisse/api/public

npm install
npm run dev     # http://localhost:5173, relaie les API vers les ports ci-dessus
```

Chaque API a besoin de `APP_ENV=dev` et d'un `DATABASE_URL` vers la base locale (voir le README de chaque dépôt).

## Vérifier

```sh
npx tsc -b          # types
npx oxlint src      # lint (la CI le lance)
npx vite build      # construction (npm run build fait tsc -b puis vite build)
```

Il n'y a pas de tests automatisés de l'interface : les règles métier sont testées dans les dépôts des API.

## Déploiement

Une poussée sur `main` lance GitHub Actions (`.github/workflows/verification-deploiement.yml`) : lint et construction, puis, si tout passe, une connexion SSH à la Dédibox avec une clé qui ne peut lancer que `jaxaj-deployer gestion`. Ce script récupère `main`, construit (`npm ci`, `npm run build`), et publie `dist/` dans `/var/www/jaxaj/gestion` par `jaxaj-publier` (le seul accès root autorisé), servi par nginx avec repli sur `index.html`. Voir `jaxaj-infra`.

**Ordre** : quand une évolution touche une API et l'interface, pousser l'API d'abord, puis l'interface ; sinon l'interface appelle une route qui n'existe pas encore.

## Charte graphique

- Couleurs (`CHARTE` dans `src/theme.ts`) : Club noir `#000000` et blanc ; Joker vert `#009543` et violet `#82368c` ; Euskadi rouge `#dc241f`, vert `#009543` et blanc ; Béarn jaune `#ffd700`, rouge `#ff0000` et bleu `#0000ff` ; Productions : l'inverse du Club (blanc majoritaire).
- Thème (`src/theme.ts`) : sombre uniquement, fonds `#121212`, cartes `#1c1c1e`, dialogues `#26262a`, barre du haut noire, vert et violet du Joker éclaircis pour les actions. Les organisations ont leurs propres couleurs (couleur principale, bandes, texte, liseré), saisies dans leur fiche et affichées par `Pastille` et `EtiquetteOrganisateur`.
- Marque : `public/logo-jaxaj-mc.svg` (logo blanc sans fond, posé sur la barre du haut et l'écran de connexion par le composant `Logo`), favicon `public/favicon.svg` avec `favicon-32.png`, `apple-touch-icon.png` et `icone-192.png`.

## Logo et icônes

- `design/` : les sources dessinées (Illustrator) : `logo-jaxaj-mc.svg` (JaXaJ MC, blanc sur fond noir) et `J-rond.svg` (le J de joker dans un rond). `J-rond.svg` porte aussi, dans des calques masqués, des variantes pour les chapitres (`JMCB` pour le Béarn, `JMCE` pour Euskadi avec l'ikurriña, un cadre rouge, etc.) : à réutiliser pour des emblèmes de chapitre, mis de côté pour le moment.
- `public/logo-jaxaj-mc.svg` : le même logo sans le fond noir.
- `public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icone-192.png` : le J dans son rond, allégé (1 Ko) à partir de `design/J-rond.svg`, avec ses déclinaisons en PNG.
