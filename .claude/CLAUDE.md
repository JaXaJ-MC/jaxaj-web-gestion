# jaxaj-web-gestion : repères pour reprendre le projet

Interface React de tout l'outil de gestion du club JaXaJ MC (membres, événements, caisse). Elle n'a ni base ni règle métier : elle appelle les API des dépôts voisins (`jaxaj-api-comptes`, `jaxaj-api-membres`, `jaxaj-api-evenements`, `jaxaj-api-caisse`, tous dans `/Users/ymi/Projects/jaxaj/`, organisation GitHub `JaXaJ-MC`). Le README décrit les écrans et l'usage ; ce fichier dit comment travailler dans le code et ce qui a été décidé avec l'utilisateur.

## Pile et commandes

React 19, TypeScript 7, Vite 8, MUI 9 (thème sombre), react-router 8, dayjs, MUI X date pickers. Node 24 obligatoire : `export PATH=~/.nvm/versions/node/v24.22.3/bin:$PATH` (le Node par défaut du Mac est 16).

- Vérifier : `npx tsc -b`, `npx oxlint src` (la CI le lance), `npx vite build`. Aucun test d'interface.
- Lancer : `npx vite` sur http://localhost:5173 ; les API en `php -S 127.0.0.1:800x -t public` (comptes 8000, membres 8001, événements 8002, caisse 8003 ; celle des événements ne démarre pas toute seule) avec `APP_ENV=dev` et `DATABASE_URL=postgresql://test@127.0.0.1:5432/jaxaj_dev?serverVersion=15&charset=utf8`. Postgres.app, port 5432, base `jaxaj_dev`, binaires dans `/Applications/Postgres.app/Contents/Versions/15/bin` (hors du PATH).
- Compte de test local : `essai@jaxaj.local` (mot de passe : voir la mémoire de l’utilisateur et le CLAUDE.md privé de `jaxaj-infra`, jamais dans un dépôt public) (compte de développement, droits comptes, membres, événements et caisse en administrateur). **Chaque fois que j'ouvre une page localhost dans le navigateur de l'utilisateur (`open http://localhost…`), je lui redonne dans le même message l'adresse, ce compte et ce mot de passe.**
- Droits dans le jeton : après un changement de droits, se déconnecter puis se reconnecter. Pour tester une autre vue, changer `compte.attribution` en local (application, rôle, périmètre = UUID d'organisation), puis rétablir.
- Piège zsh : ne pas stocker une commande `psql` avec ses options dans une variable ; utiliser une fonction `q() { psql … "$@"; }`. Sur macOS, `sed -i ''`.

## Architecture des dossiers

- `src/App.tsx` : routes (toutes les pages sous `<Protege />` puis `<Cadre />`, chargées à la demande avec `lazy`), anciennes adresses redirigées (`Ancienne`).
- `src/applications.tsx` : la liste des applications (clé = préfixe des droits, chemin, icône, couleur), `applicationsDe(droits)`, `applicationDe(chemin)`, `racineDe(chemin)`. Menu à neuf points et accueil s'en servent.
- `src/api/` : `client.ts` (JWT en mémoire, renouvellement par cookie, `api(app, chemin, {methode, corps})`, `ErreurApi`, `peut`, `aLeDroit`), `session.tsx`, `types.ts`, `reference.ts` (organisations et catégories en cache), `evenements.ts`, `caisse.ts` (types et appels de la caisse, `euros`, `eurosSignes`, `nomComplet`, `enCentimes`), `groupes.ts`, `structures.ts`.
- `src/composants/` : `Cadre` (barre du haut, menu des applications, pastille du nombre de doublons alimentée par `GET /api/doublons/nombre` et rafraîchie par `doublons.ts` après une fusion ou un « écarter »), blocs de la fiche (`Bloc*`), `DialogueComptage` (comptage des espèces, partagé par l'ouverture, la clôture et les caisses supplémentaires), `Pastille` et `EtiquetteOrganisateur` (couleurs des organisations), `Embleme` (logo, lauburu), etc.
- `src/pages/` : `Accueil` (choix d'application), `Connexion`, `Recherche` (liste des membres), `Fiche`, formulaires, `Tarifs`, `Groupes`, `Doublons`, `Organisations`, `Agenda` (+ `agenda/` : onglets Événements, Calendriers, Lieux), `Caisse` (hub à plusieurs chapitres), `TableauDeBordCaisse`, et `caisse/` : `Accueil` (écran 1), `Ouverture` (2), `Soiree` (3, contient aussi `FicheNote` et `Paiement`), `Cloture` (4), `Supplementaires`, `useChapitre`.
- Helpers purs : `filtres.ts`, `tri.ts`, `fullPatch.ts`, `arbre.ts`, `couleurs.ts`, `texte.ts`, `titre.ts` (`useTitre`).
- `design/` : sources dessinées ; `public/` : logo et icônes.

## Conventions

- Tout en français, avec les accents (interface, commentaires, messages de commit). Prose et commentaires : un paragraphe sur une seule ligne, jamais coupé à une largeur de colonne (règle globale de l'utilisateur).
- Montants en **centimes entiers** partout (API et état) ; on ne formate qu'à l'affichage (`euros`, `eurosSignes`). Saisie d'un montant en euros : `enCentimes`.
- Nom d'une personne affiché : le **surnom (nom de route) s'il existe, sinon « prénom nom »** (`nomComplet`). La recherche reste sur nom, prénom et surnom.
- MUI 9 : `alignItems`, `justifyContent` et `flexWrap` d'un `Stack` ne sont plus des props, ils passent par `sx` (`<Stack direction="row" sx={{ alignItems: 'center' }}>`). `Stack` avec `useFlexGap` pour `flexWrap` + `spacing`.
- oxlint (`react/rules-of-hooks`, plus les règles React du compilateur) : pas de `setState` synchrone dans un `useEffect` (`set-state-in-effect`), pas d'appel impur pendant le rendu comme `new Date()` ou `Math.random()` (`purity`) : initialiser l'état directement (`useState(() => …)`), dériver pendant le rendu, ou reconstruire par une `key`. Les avertissements `only-export-components` des fichiers qui exportent aussi des constantes sont connus et tolérés.
- **Un composant à état local qu'on veut repartir de zéro à chaque ouverture se monte seulement quand on l'utilise** (`{action && <DialogueComptage … />}`), au lieu d'un `open` piloté par un effet : c'est le cas de `DialogueComptage`, `FicheNote`, `Paiement`.
- Les appels d'API passent par `api('<application>', '/api/…')` ; les erreurs sont des `ErreurApi` dont le message (champ `detail` du serveur) est montré tel quel à l'utilisateur.
- **Actualisation de la soirée** : pas de rechargement possible en plein écran, donc `useActualisation` relance le chargement toutes les 15 s (écran visible) et au retour de visibilité ; les échecs en arrière-plan sont silencieux ; bouton ⟳ dans l'en-tête. Ne pas réintroduire un tri par montant : la liste est alphabétique côté serveur.
- **Caisse en portrait et en paysage** (tablette de caisse, 1024 × 768 en paysage, décidé le 28/12/2026) : le style de base est celui du téléphone (une colonne, 560 px) ; à partir de `md` (900 px) les écrans passent sur deux colonnes (`Cadre` élargit le conteneur à `lg` sous `/caisse`) : hub et soirée en grille de cartes, recherche dans l'en-tête collant de la soirée, fiche d'une note (action à gauche, réglages et historique à droite), accueil du chapitre (état à gauche, ouverture et caisses supplémentaires à droite), comptage (infos à gauche, coupures sur deux colonnes à droite, sans défilement). Tester avec la tablette : `adb reverse tcp:5173 tcp:5173`, puis `http://localhost:5173` (un rechargement de page déconnecte en local : naviguer dans l'application).
- **Trois applications installables sur la tablette** (décidé le 28/12/2026) : « Gestion JaXaJ » (`manifest.webmanifest`, départ `/`), « Caisse JaXaJ » (`manifest-caisse.webmanifest`, départ `/caisse`) et « Membres JaXaJ » (`manifest-membres.webmanifest`, départ `/membres`), chacune avec son icône ronde (rouge ou vert, pictogramme blanc de `applications.tsx`, sans version « masque » : le lanceur de la tablette la carrait avec un liseré blanc ; coins transparents obligatoires, un PNG sorti de `qlmanage` a des coins blancs) dans `public/`. Un script en tête de `index.html` choisit le manifeste d'après l'adresse de la page ouverte : on installe depuis `/caisse`, `/membres` ou `/` (« Installer l'application » dans le menu de Chrome). Les trois ont la portée `/` (le menu des applications reste dans l'application installée) et un `id` propre. Événements : pas encore. Chrome 109 de la SM-T555 sait fabriquer ces applications (WebAPK) ; après un changement de manifeste, désinstaller puis réinstaller l'icône.
- Les boutons de saisie de la caisse ont au moins 44 à 56 px de haut (téléphone). L'en-tête collant de l'écran de soirée se cale sous la barre du haut (`top: { xs: 59, sm: 67 }` : hauteur de la barre 56 ou 64 px + 3 px de liseré).
- Un écran de la caisse ne dépend jamais de ce qu'on a fait avant : il relit l'état au serveur (`useChapitre`) et redirige (`Navigate`) si l'écran n'a plus de sens (ouverture alors qu'une caisse est ouverte, clôture sans caisse ouverte).

## Décisions prises avec l'utilisateur (et options écartées)

- **Adresses** : l'interface vit sous `/membres/…`, `/evenements/…` et `/caisse/…`. nginx ne réserve à PHP que `/…/api` (et `/evenements/public`), `/comptes/…` restant entièrement à l'appli des comptes. Les anciennes adresses (`/liste`, `/agenda`, `/personnes/…`, `/tarifs`, `/groupes`, `/doublons`, `/organisations`) redirigent. Ne jamais ajouter une page de l'interface sous un préfixe réservé à une API. Une nouvelle route PHP doit rester sous `/api`.
- **Accueil** `/` : choix d'application s'il y en a plusieurs, redirection directe s'il n'y en a qu'une. Le logo ramène à la racine de l'application en cours.
- **Thème sombre uniquement** (le noir et blanc pur était jugé trop tranché ; mode clair seulement si demandé). Barre du haut noire (le Club), vert et violet du Joker éclaircis pour les actions.
- **Emblèmes de chapitre : laissés de côté** pour l'instant (l'utilisateur l'a dit explicitement) ; les variantes sont dans les calques masqués de `design/J-rond.svg`. Ne pas les reprendre sans demande.
- **Menu des applications** : tuiles à la largeur de leur texte, coins peu arrondis, application en cours sur fond discret et en gras, sans bordure (la première version, trop arrondie, a déplu).
- **Caisse** : parcours en quatre écrans (accueil du chapitre, comptage d'ouverture, soirée, comptage de clôture). Une personne qui ne tient qu'un chapitre n'a pas de hub ; l'administration d'un seul chapitre non plus (elle arrive à l'écran 1 avec « Tableau de bord » et « Caisses supplémentaires »). Plage de comptage par défaut : de 50 € à 10 centimes ; 200 € et 100 € se rajoutent au-dessus, 5, 2 et 1 centime en dessous, et sont proposés d'emblée si le dernier comptage du chapitre en avait. Ouverture : comptage préparé avec la dernière fermeture, écart affiché. Clôture : préparé avec le fonds d'ouverture, on ajuste avec + et −, confirmation si la soirée a rapporté exactement zéro.
- **Notes à crédit** (écran de soirée) : lignes avec +2,50 € et +5 € (changé le 27/12/2026, avant : +1 € et +2,50 €) (deux boutons suffisent, voulu par l'utilisateur) et Payer ; rouge au-dessus du seuil de rappel de la personne (45 € par défaut), jaune dès 80 % de ce seuil ; alerte à chaque ajout au-dessus du seuil, **sans jamais bloquer** (l'utilisateur veut éviter le papier-crayon). Règlement en totalité (un bouton) ou en partie. Une note par personne et par chapitre.
- **Droits de la caisse** : seulement deux, `caisse:tenir[:chapitre]` et `caisse:admin[:chapitre]`. Qui tient la caisse peut ajouter et encaisser des notes ; l'administration valide les personnes hors règle, fixe les seuils, ouvre les caisses supplémentaires, corrige.
- **Écartés** : droit distinct « notes » ; une note par personne tous chapitres confondus ; lien d'une soirée avec un événement (pas pour l'instant) ; saisie des ventes au comptant (la caisse ne connaît que les comptages et les notes).

## Pièges

- **Ordre de déploiement** : pousser l'API avant l'interface qui l'appelle, et la migration SQL fait partie du déploiement de l'API. Si l'interface part avant, elle appelle des routes inexistantes.
- **Droits dans le JWT** : un compte à qui l'on vient de donner un droit ne le voit qu'après reconnexion.
- La liste des droits qui ouvrent l'interface est codée dans `Protege` (`src/App.tsx`) et dans `applicationsDe` ; une nouvelle application doit y figurer.
- `Cadre` n'affiche les liens propres aux membres (Liste, Nouvelle fiche, Tarifs…) que dans l'application des membres.
- La liste des membres, les fiches et les formulaires sont chargés à la demande : ne pas les importer statiquement dans `App.tsx` (le calendrier MUI X est lourd).

## Travailler avec l'utilisateur

- **Demander avant de pousser**, et pousser dans l'ordre : membres, puis étape serveur éventuelle, événements, caisse, calendrier, **gestion en dernier**. Vérifier la CI et la réponse en ligne après chaque poussée. Les dépôts `jaxaj-infra` (privé, déployé à la main) sont poussés à part.
- Commits : identité git `MaXo2` (`git -c user.name=MaXo2 commit`), message terminé par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- **Jamais de secret dans le dépôt** (mots de passe d'application Gmail, clé Google Places, clés de déploiement). Pas de données personnelles dans des dépôts publics.
- Je n'ai pas de sudo sur la Dédibox : j'écris les commandes ou scripts, l'utilisateur les lance (`scp` puis `ssh -t maxo@51.159.2.167 'sudo bash ~/installation/installer.sh <étapes>'`).
- Quand l'utilisateur donne un retour, répondre en français, court, dire ce qui est vérifié et ce qui ne l'est pas (je ne vois pas les écrans : le dire).

## État et pistes

En ligne : accueil à choix d'application, membres, événements, caisse (ouverture, soirée avec notes, clôture, caisses supplémentaires, tableau de bord avec notes), testés en local et par les API ; l'utilisateur doit tester la caisse avec de vraies données et fera un retour.

Pistes évoquées, non commencées : page web publique du calendrier avec liens d'inscription puis inscriptions aux événements ; ventes et dépenses dans la caisse (écarts) ; question restée ouverte sur les fiches de chapitre (harmoniser organisation et fiche structure) ; emblèmes de chapitre ; mode clair ; mot de passe d'application Gmail de Productions.

- **Fiche, traçabilité et caisse** (demande du 27/12/2026) : la fiche d'une personne doit regrouper ses réglages et ses actions dans les autres applications. `BlocCaisse` (réglages du crédit par chapitre, mêmes composants que l'écran de la soirée : `ParametresCredit`) et `BlocTracabilite` (flux fusionné des applications, 20 par 20 puis tout, filtre par application). Ajouter une application = lui faire exposer `GET /api/personnes/{id}/activite?limite=` (même format que membres et caisse) et l'ajouter à `sources` de `BlocTracabilite`. Pas de journal central (écarté) : chaque application répond pour ses propres tables.
