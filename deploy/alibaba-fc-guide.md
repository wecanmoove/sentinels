# Deploiement de SentinelOps sur Alibaba Cloud Function Compute

Ce guide accompagne le deploiement, depuis un clone du depot jusqu'a un point de terminaison HTTPS public execute sur Alibaba Cloud Function Compute en runtime personnalise. C'est la procedure utilisee pour produire la preuve de deploiement du hackathon.

## Prerequis

Un compte Alibaba Cloud avec Function Compute active. Une cle API DashScope, obtenue depuis Alibaba Cloud Model Studio a l'adresse suivante: https://dashscope.console.aliyun.com/ et donnant acces au modele qwen-plus. Node.js version 18 ou superieure et npm installes sur le poste de travail.

## Construction du projet

```bash
git clone https://github.com/aleobois-arch/SentinelOps.git
cd SentinelOps
npm install
cp .env.example .env
```

Editer le fichier .env et renseigner QWEN_API_KEY avec la cle DashScope, puis compiler et verifier en local avant tout deploiement.

```bash
npm run build
npm start
curl http://localhost:9000/health
```

## Preparation du paquet de deploiement

Selectionner exactement ces quatre elements et les compresser directement dans deploy.zip, en compressant les elements eux memes et non le dossier parent qui les contient: le dossier dist, le dossier node_modules, le fichier package.json et le fichier .env. La commande suivante automatise cette etape.

```bash
make package
```

## Creation de la fonction sur Alibaba Cloud

Ouvrir la console Function Compute a l'adresse https://fcnext.console.aliyun.com/ et creer un service, par exemple sentinelops-svc, en activant l'acces internet. Creer ensuite une fonction dans ce service avec un runtime personnalise base sur Node.js 18 ou 20, un declencheur HTTP, et charger le paquet deploy.zip. La commande de demarrage doit etre node dist/server.js, le port d'ecoute doit etre 9000, la memoire allouee 512 megaoctets, et le delai d'execution maximal 300 secondes puisqu'un pipeline complet enchaine plusieurs appels au modele de langage.

Dans la configuration de la fonction, ajouter les variables d'environnement suivantes plutot que d'embarquer le fichier .env dans le paquet: QWEN_API_KEY avec la cle DashScope, QWEN_BASE_URL avec la valeur https://dashscope-intl.aliyuncs.com/compatible-mode/v1, et QWEN_MODEL avec la valeur qwen-plus. Creer enfin le declencheur HTTP en autorisant les methodes GET et POST, avec une authentification anonyme pour la demonstration du hackathon.

## Verification du deploiement

Ouvrir l'URL du declencheur dans un navigateur pour verifier que le tableau de bord SentinelOps se charge correctement. Appeler ensuite GET /health et confirmer que la reponse contient le statut ok. Soumettre enfin l'alerte d'exemple pre remplie dans le formulaire et verifier que les cinq agents s'executent et que la chronologie se remplit progressivement.

Pour l'enregistrement de la preuve de deploiement demandee par le hackathon, montrer cote a cote la console Function Compute avec le nom de la fonction, la region et le runtime personnalise, l'URL publique du declencheur qui repond sur /health, et une execution complete d'un incident dans le tableau de bord.

## Ajustement du delai d'execution

Chaque appel d'agent au modele qwen-plus prend environ 5 a 20 secondes. Un pipeline complet correspond a cinq appels sequentiels. Conserver un delai d'execution de 300 secondes dans Function Compute offre une marge confortable. En cas de changement de modele ou d'ajout d'un agent supplementaire, augmenter ce delai dans la configuration de la fonction, section parametres de base, champ periode d'expiration de l'execution.

## Maitrise des couts

Le pipeline effectue exactement cinq appels au modele de langage par incident, avec un maximum de 2048 tokens et une temperature de 0.3, ce qui rend le budget de tokens previsible et borne par incident. Function Compute facture a la requete et au temps d'execution, et redescend a zero instance entre deux incidents: un deploiement inactif ne coute rien en calcul.
