# INFPP Studio
Galerie de la filière à Béni Mellal-Khénifra. HTML, CSS et JavaScript statiques pour GitHub Pages. SDK Firebase Web et icônes Lucide inclus. Aucun serveur Node requis.

## Gestion
Le propriétaire Firebase doit créer son compte étudiant sur le site puis copier son UID dans Authentication. Dans Firestore, créer un document admins/UID avec un champ active égal à true. La présence du document accorde les droits, sa suppression les révoque. Se reconnecter. Ne jamais désigner un compte sans en vérifier le propriétaire.

Mon espace puis Modération permet de valider les demandes après vérification des étudiants et de publier ou refuser les projets. Les exemples illustratifs disparaissent à la première publication. Les favoris sont propres au navigateur.

## Stockage
La couverture JPEG est optimisée sur le navigateur. Les pièces jointes sont divisées en blocs dans Firestore et chargées à la demande. Limite dans le formulaire de 7 Mo cumulés hors couverture, 6 fichiers maximum. Surveiller les quotas Spark. Pour retirer définitivement les données refusées, supprimer la fiche et sa sous-collection parts depuis la console. Éviter toute donnée confidentielle.

## Déploiement
Branche main, répertoire racine. config.js contient uniquement les paramètres publics Firebase. Authentication par e-mail et mot de passe et Firestore par défaut. Règles fournies dans firestore.rules. Ne pas utiliser de clés privées dans le dépôt.
