# Changelog / Historique

## 0.3.0 — 2026-12-12 — Mise à jour automatique / Unreleased

### Français
- Mise à jour automatique (application de bureau) : une vérification 10 secondes après le lancement, puis toutes les 24 heures, affiche un bandeau discret avec les nouveautés et les boutons « Installer » / « Plus tard ». Le téléchargement est vérifié avec une signature Minisign (clé publique intégrée à l'app) avant que l'installateur remplace l'app en silence, en gardant toutes les données, puis l'app se relance. Réglage « Rechercher les mises à jour automatiquement » (activé par défaut) et bouton « Rechercher maintenant ». Seule connexion ajoutée : GitHub ; rien de personnel n'est envoyé. Les installations Linux .deb ne peuvent pas se mettre à jour sur place : le bandeau renvoie vers la page de la version.
- Versions : la CI signe les installateurs et l'archive de mise à jour macOS et publie `latest.json` avec la version (secrets `UPDATE_SIGNING_KEY` et `UPDATE_SIGNING_KEY_PASSWORD`).
- Dernière installation manuelle : il faut installer à la main la première version qui contient ce système ; les suivantes se mettent à jour seules.

### English
- Automatic updates (desktop app): a check 10 seconds after launch, then every 24 hours, shows a discreet banner with the release notes and "Install" / "Later" buttons. The download is verified against a Minisign signature (public key embedded in the app) before the installer replaces the app silently, keeping all data, and the app relaunches. Setting "Check for updates automatically" (on by default) and "Check now" button. The only connection added is GitHub; nothing personal is sent. Linux .deb installs cannot update in place: the banner links to the release page.
- Releases: the CI signs the installers and the macOS update archive and publishes `latest.json` with the release (secrets `UPDATE_SIGNING_KEY` and `UPDATE_SIGNING_KEY_PASSWORD`).
- Last manual installation: users must install the first version containing this system by hand; later ones update themselves.

## 0.2.1 — 2026-12-11 — Sécurité / Security

- `serde_json` 1.0.157 : corrige RUSTSEC-2026-0649, RUSTSEC-2026-0650 et RUSTSEC-2026-0659 (lecture de JSON non fiable). `serde` 1.0.230 (la 1.0.229 a été retirée). Aucune nouvelle fonctionnalité.
- `serde_json` 1.0.157: fixes RUSTSEC-2026-0649, RUSTSEC-2026-0650 and RUSTSEC-2026-0659 (untrusted JSON parsing). `serde` 1.0.230 (1.0.229 was yanked). No new features.

## 0.2.0 — 2026-12-03

### English
- Share and compare: export your collection (or one brand, with or without photos) to a small file, and open another player's file to see which cars you have in common. No server; imported files are strictly validated (format, version, size, ids, photos) and only displayed, never merged or executed.
- Dependencies updated: Tauri 2.13 (API, CLI, crate), onnxruntime-web 1.31, React 19.3, Vite 8.4, Vitest, lucide-react; security fixes `cookie` 0.18.3 (RUSTSEC-2026-0594) and `url` 2.5.9 (RUSTSEC-2026-0592).
- Minimum Rust version corrected to 1.92 (required by the dependencies).
- CI: the Rust audit ignores RUSTSEC-2024-0429 (glib, GTK3 stack of Tauri on Linux, not fixable until Tauri moves to gtk-rs 0.20); `tiny_http` is kept because the desktop app needs an embedded HTTP server for phones on the local network.

### Français
- Partage et comparaison : exportez votre collection (ou une marque, avec ou sans photos) dans un petit fichier et ouvrez celui d'un autre joueur pour voir les voitures en commun. Sans serveur ; les fichiers importés sont strictement validés (format, version, taille, identifiants, photos) et seulement affichés, jamais fusionnés ni exécutés.
- Dépendances mises à jour : Tauri 2.13 (API, CLI, crate), onnxruntime-web 1.31, React 19.3, Vite 8.4, Vitest, lucide-react ; correctifs de sécurité `cookie` 0.18.3 (RUSTSEC-2026-0594) et `url` 2.5.9 (RUSTSEC-2026-0592).
- Version minimale de Rust corrigée à 1.92 (exigée par les dépendances).
- CI : l'audit Rust ignore RUSTSEC-2024-0429 (glib, pile GTK3 de Tauri sous Linux, non corrigeable tant que Tauri n'est pas passé à gtk-rs 0.20) ; `tiny_http` est conservé car l'app de bureau a besoin d'un serveur HTTP intégré pour les téléphones du réseau local.

## 0.1.0 — 2026-11-11

### English
- First public version, rebuilt from the original prototype.
- Catalogue of 543 cars (1980–2026, 74 brands) with rarity, indicative value, power, energy and factory paint names.
- On-device recognition (ResNet-50, int8, 196 models) with top-5 suggestions; fixed the label order that made the prototype wrong most of the time (accuracy on the test set: 7/24 → 22/24).
- Manual capture for every car, marked as not AI-verified.
- Rotatable 3D model per body type, filters, sorting and "by year" view.
- Full JSON backup with merge or replace import.
- Local server in the desktop app (pairing code, rate limiting, validated data) and a Node/Docker server for self-hosting; per-photo merge with deletions.
- Interface in 8 languages; bundled runtime, no external requests.
- Installers for Windows, macOS (universal) and Linux.

### Français
- Première version publique, reconstruite à partir du prototype.
- Catalogue de 543 voitures (1980–2026, 74 marques) avec rareté, valeur indicative, puissance, énergie et noms de teintes d'usine.
- Reconnaissance sur l'appareil (ResNet-50, int8, 196 modèles) avec cinq propositions ; correction de l'ordre des étiquettes qui faisait se tromper le prototype la plupart du temps (précision sur le jeu de test : 7/24 → 22/24).
- Capture manuelle pour toutes les voitures, signalée comme non vérifiée par l'IA.
- Modèle 3D orientable par carrosserie, filtres, tris et vue « Par année ».
- Sauvegarde JSON complète, import en fusion ou en remplacement.
- Serveur local dans l'app de bureau (code de jumelage, limitation des tentatives, données validées) et serveur Node/Docker pour l'auto-hébergement ; fusion photo par photo avec suppressions.
- Interface en 8 langues ; moteur inclus, aucune requête externe.
- Installateurs Windows, macOS (universel) et Linux.
