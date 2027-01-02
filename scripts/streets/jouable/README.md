# Essai privé sur téléphone

Le générateur écrit un seul fichier `jouable/index.html` dans le dossier de recherche des circuits. Ce fichier contient le jeu, les quatre tracés, les dessins et les circuits de la voie A et de la voie B retenus pour cet essai. Il n’entre ni dans le catalogue ni dans la distribution du site.

Ouvrir le fichier dans un navigateur qui exécute JavaScript et dispose de WebGL 2. Un aperçu de fichier qui bloque les scripts ne permet pas de conduire. Toucher une carte pour partir. Le kart accélère seul. Glisser le pouce de chaque côté pour le guider, ou utiliser les flèches au clavier. La pause permet de reprendre, de recommencer ou de changer de circuit. L’essai s’ouvre en image détaillée pour examiner les rues. Dans la pause, toucher « Image détaillée » pour passer en mode automatique si le téléphone ralentit. Le jeu se met en pause quand la page disparaît.

## Reconstruction

Depuis la racine du dépôt, passer le chemin absolu du dossier privé des circuits. Les deux commandes passent séparément par le créneau d’essai de la machine.

```sh
rtk proxy "$ESSAI" node scripts/streets/jouable/build.mjs "$CIRCUITS"
rtk proxy "$ESSAI" node scripts/streets/jouable/check.mjs "$CIRCUITS"
```

Le contrôle accepte un exécutable Chromium dans `BROWSER`. Il démarre hors ligne avec une page vierge. Il vérifie la visibilité des quatre choix sur cinq formats de téléphone ou tablette. Après le départ, il contrôle le déplacement de la caméra et enregistre le geste de direction. Il vérifie aussi la pause, la rotation, le redémarrage et les requêtes du navigateur. Les captures et les mesures restent dans `detail/page-b/jeu`, hors du fichier à transmettre.

## Contenu

Le menu local charge les données en mémoire. Seul le parcours choisi est assemblé. Les Îles, Montmartre et Invalides utilisent les mêmes douze sections de finition que la prévisualisation du site. Opéra reprend le relevé et les volumes de la voie A. Le départ attend le dessin détaillé. La session dure un tour, avec aide à la conduite, huit karts de base et sans sauvegarde. Les photographies restent dans les dossiers d’étude.

Le site passe toujours par son propre sélecteur et son inventaire de sections. Il peut démarrer avec le dessin simple si les compléments manquent. Ne pas publier le dossier d’essai.
