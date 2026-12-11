# Atelier météo 3D

Globe météo 3D pédagogique pour comprendre les cartes aéronautiques (TEMSI, WINTEM) : vent par niveau de vol, isobares, centres D et A, fronts et surfaces frontales, nuages à leur altitude (avec une animation par genre), courants-jets, creux et dorsales à 500 hPa, circulation générale. Toucher un élément ouvre sa fiche explicative ; toucher le sol ouvre la colonne d'air.

> **Étape 1 (actuelle)** : les données sont **simulées** (scénario de cours). L'étape 2 branchera les vraies prévisions des modèles (ARPEGE/AROME, IFS, GFS, ICON) préparées toutes les 6 h par GitHub Actions.

## Lancer en local

Le site est statique (aucune compilation). Depuis le dossier du dépôt :

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000 (un serveur est nécessaire à cause des modules JavaScript).

## Déployer sur Cloudflare (Workers, assets statiques)

Le dépôt contient `wrangler.jsonc` (site statique servi par un Worker, sans script) et `.assetsignore` (fichiers non publiés).

1. Cloudflare → Workers & Pages → Create → **Import a repository** (Connect to Git), choisir ce dépôt.
2. Laisser la build command vide et la deploy command par défaut `npx wrangler deploy`.
3. Deploy. Le site est servi sur `atelier-meteo-3d.<ton-sous-domaine>.workers.dev`, et chaque `git push` sur `main` le met à jour.

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Interface (panneaux, curseur horaire) et chargement de CesiumJS 1.147 depuis jsDelivr |
| `css/app.css` | Styles |
| `js/app.js` | Globe Cesium, couches (isobares, fronts, jets, reliefs, cellules, champ coloré, particules), clic, leçons |
| `js/atmo.js` | Atmosphère du scénario : pression, vent, température, humidité, fronts, jets, surface 500 hPa. **C'est ce module que l'étape 2 remplace par les données réelles**, avec la même interface. |
| `js/clouds.js` | Génération des nuages et animation propre à chaque genre |
| `js/explain.js` | Textes des fiches explicatives |

## Fonds de carte

- **Type TEMSI** (défaut) et **Nuit** : tuiles CARTO / OpenStreetMap.
- **Satellite** : Esri World Imagery.
- **OACI 1/500 000** : SCAN OACI de l'IGN, demande une clé personnelle Géoplateforme (saisie dans le panneau, gardée dans le navigateur).
- **Hors ligne** : Natural Earth fourni avec Cesium.

## Droits

- Les cartes TEMSI/WINTEM d'Aéroweb ne sont **pas** rediffusées (conditions Météo-France). Le site les recrée à partir des modèles.
- Données SIA : Licence Ouverte. Modèles Météo-France : Licence Ouverte. Fonds : © OpenStreetMap contributors, © CARTO, Esri, © IGN.
