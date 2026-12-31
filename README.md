# INFPP Studio · Béni Mellal-Khénifra

Application statique bilingue pour GitHub Pages. La racine de main contient le site. config.js conserve les paramètres publics du projet Firebase infpp-studio. Les comptes utilisent Authentication par e-mail et mot de passe.

## Mise en service

- Conserver les administrateurs existants dans admins/{uid}. Seule la console de confiance gère ces documents. Le badge du créateur ne donne aucun accès.
- Comparer les règles actives de Firestore avec firestore.rules puis déployer le fichier après vérification des éventuelles règles propres au projet. En CLI avec le compte administrateur connecté, utiliser `firebase deploy --project infpp-studio --only firestore:rules`. Ajouter l’index décrit dans firestore.indexes.json pour la première page de 12 projets. Si l’index manque, la galerie utilise la requête historique. Les autres pages et les recherches utilisent le catalogue complet.
- La lecture du document studio/settings active les extensions. En attendant les nouvelles règles, la galerie, le dépôt, les étapes Process, la mise à la une, les portfolios par auteur, la modération de base et les favoris locaux restent utilisables. Les cœurs hors connexion au service social et sur les exemples sont propres à l’appareil. Les projets illustratifs sont remplacés dès la première publication.
- La galerie accepte six pièces jointes pour un total de 7 Mo après compression. Pour utiliser le mode Storage (50 Mo cumulés côté formulaire), vérifier la disponibilité et le coût du bucket, déployer storage.rules, autoriser les lectures Firestore du service Storage et vérifier la configuration CORS pour le domaine GitHub Pages. Ensuite seulement cocher Storage dans la gestion de contenu. Les anciennes pièces restent lisibles. Les URL de téléchargement Firebase partagées peuvent rester valides après dépublication. Révoquer les jetons des fichiers à retirer définitivement et supprimer les données associées via la console.
- Les pièces jointes, les profils et les images doivent être destinés à la publication. Les rôles, votes, notes et mentions J’aime contiennent des identifiants publics. Les adresses e-mail des membres, les favoris et les notifications ne sont pas publics. Pour une forte fréquentation, prévoir une agrégation serveur et des limites d’envoi. Le tableau de bord mesure les visites par session d’onglet et les vues de projets sur les 2 000 derniers événements. Ces chiffres sont indicatifs.

## Utilisation

- Mon espace → Tableau de bord → Contenu et identité pour remplacer le symbole provisoire, modifier la présentation et ajouter les ressources autorisées de la filière. Les liens des photos, du MP4 et de la visite doivent être en HTTPS.
- Les profils proposent un QR et la commande d’impression PDF. Dans Process, inscrire chaque étape sur une ligne et choisir les fichiers dans le même ordre.
- Les enseignants approuvés évaluent sur 10. Un compte peut changer son vote jusqu’à la clôture. Le score combine 50 % de part des voix et 50 % de moyenne du jury. En cas d’égalité, l’identifiant départage les projets. Après clôture, l’administration valide le podium et les certificats du studio deviennent imprimables. Le Hall of Fame réunit les podiums et les distinctions par année.
- Après activation des nouvelles règles, retirer un projet le dépublie sans effacer ses fichiers. La suppression d’un commentaire est définitive.
- Le cache hors ligne contient uniquement les ressources statiques et les illustrations. Les services partagés nécessitent le réseau. Les polices Manrope et Vazirmatn sont distribuées avec leur licence OFL. QR Code Generator de Kazuhiko Arase est distribué sous licence MIT.
