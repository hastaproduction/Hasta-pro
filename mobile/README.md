# HASTA PRODUCTION Mobile

Application mobile multiplateforme Android et iOS construite avec Expo et React Native.

## Démarrer

```bash
cd mobile
npm install
npx expo start
```

Scannez le QR code avec Expo Go pour tester l'interface.

## Android

Le workflow GitHub Actions `.github/workflows/build-mobile-android.yml` compile une APK de test à chaque modification du dossier `mobile/` sur la branche `main`, ou manuellement depuis Actions.

## iOS

Le projet Expo est configuré pour iOS. Une compilation installable sur iPhone nécessite une signature Apple et des certificats de distribution. Ces éléments ne sont pas stockés dans le dépôt.

## Intégrations à finaliser

La connexion Firebase, l'espace client, les commandes, les notifications push et la galerie réelle seront raccordés après validation de cette première base d'interface. Aucune connexion ni donnée fictive n'est présentée comme opérationnelle.
