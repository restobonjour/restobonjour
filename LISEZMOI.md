# Mise en ligne avec Firebase (offre gratuite)
1. console.firebase.google.com : ouvrez votre projet (un projet neuf évite de mélanger les règles avec un autre site).
2. Authentication > Sign-in method : activez E-mail/Mot de passe.
3. Firestore Database : créez la base (mode production). Onglet Règles : collez firestore.rules, puis Publier.
4. Authentication > Users : ajoutez VOTRE compte et copiez son UID.
5. Firestore > collection profiles > document = cet UID, champs : nom (string), role = admin (string), actif = true (boolean).
6. Paramètres du projet > application Web : copiez la configuration dans config.js.
7. Envoyez les fichiers sur GitHub Pages (ou Firebase Hosting).
8. Sur le site : Connexion > Menu > Importer le menu. Puis Réglages (adresse, téléphone, frais) et Paiement (numéros).

## À savoir
- Vérifiez chaque paiement sur l'historique Mobile Money avant de le confirmer.
- Commande annulée après paiement : remboursez à la main.
