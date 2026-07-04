# SentinelOps

Reponse autonome aux incidents de production, portee par cinq agents Qwen orchestres sur Alibaba Cloud Function Compute.

Soumission pour le Global AI Hackathon Series avec Qwen Cloud, dans la piste Autopilot Agent.

Concu et developpe par Christophe Messana, ingenieur data et ingenieur DevOps, base a Ensues la Redonne pres de Marseille, France.

## Ce que fait le projet

SentinelOps automatise de bout en bout un flux de travail reel: depuis l'instant ou une alerte se declenche jusqu'a la production d'un rapport post-incident pret pour un regulateur, avec un point d'approbation humaine place exactement la ou l'automatisation devient dangereuse.

Une alerte de production est saisie dans le tableau de bord en francais, avec le service concerne, le message et la severite selon la grille ANSSI. Cinq agents specialises prennent alors le relais.

La Vigie recoit l'alerte, confirme la severite entre P1 et P4, identifie le service touche et estime le perimetre reel de l'impact en termes d'utilisateurs, de revenu expose et de risque sur les engagements de service.

Le Limier mene une investigation forensique strictement en lecture seule: recherche d'anomalies dans les journaux, correlation avec les deploiements recents, identification des services en aval potentiellement affectes.

Le Diagnosticien conduit l'analyse de cause racine et renvoie un verdict structure comprenant la cause retenue, un score de confiance de 0 a 100 et des hypotheses alternatives.

L'Artisan construit un plan de remediation etape par etape accompagne d'un plan de retour arriere, puis qualifie le risque d'execution en faible, moyen ou critique.

Le Greffier redige un rapport post-incident complet en francais, aligne sur la directive europeenne NIS2 et sur les pratiques recommandees par l'ANSSI: resume executif, chronologie, cause racine validee, actions de remediation, mesures preventives, exposition RGPD, obligation de notification, indicateurs de delai de detection et de resolution. Le rapport s'affiche dans le tableau de bord et peut etre telecharge au format Markdown.

## Le point de controle humain

C'est l'element central du caractere pret pour la production de ce projet. La regle d'approbation est imposee par le code TypeScript et n'est jamais laissee au seul jugement du modele.

Un risque faible declenche une execution automatique de la remediation. Un risque moyen suspend le pipeline et exige une validation de la direction des systemes d'information dans le tableau de bord. Un risque critique exige en plus la validation du responsable de la securite des systemes d'information.

Si la reponse du modele est mal formee, l'analyseur retombe par prudence sur un risque critique, ce qui renforce toujours le controle humain plutot que de le reduire. Le rapport post-incident est produit meme dans l'etat en attente, de sorte que la personne qui approuve dispose deja d'un rapport complet au moment de decider.

## Pourquoi ce projet a de la valeur

Les equipes d'astreinte perdent un temps considerable a chaque incident sur le tri, la correlation des signaux et la redaction du rapport, et la directive NIS2 fait desormais de cette derniere etape une obligation legale pour de nombreux operateurs europeens. SentinelOps condense l'ensemble du cycle, qualification, investigation, diagnostic, plan d'action et documentation, en environ une minute de travail autonome, tout en laissant un humain decider de tout ce qui presente un risque reel. Le pipeline est borne par construction: exactement cinq appels au modele de langage par incident, ce qui rend le cout previsible.

## Architecture

Le detail complet du schema et des choix de conception se trouve dans docs/architecture.md.

Le navigateur affiche un tableau de bord glassmorphism en francais et envoie l'alerte par une requete POST vers /incident. Le backend s'execute sur Alibaba Cloud Function Compute en runtime personnalise Node.js. Un serveur Express recoit la requete et la transmet a l'orchestrateur, qui fait executer successivement La Vigie, Le Limier, Le Diagnosticien et L'Artisan, chacun interrogeant Qwen via l'API DashScope avec le modele qwen-plus. Selon le niveau de risque retenu par L'Artisan, la remediation est executee automatiquement ou mise en attente d'une approbation humaine. Le Greffier redige ensuite le rapport post-incident, et le resultat complet est renvoye au navigateur sous forme de JSON pour alimenter la chronologie en direct, le lecteur de rapport et le panneau d'approbation.

Le backend est entierement sans etat: le contexte de l'incident voyage dans les requetes HTTP elles memes, ce qui correspond parfaitement a une execution serverless capable de redescendre a zero instance entre deux incidents. Aucune base de donnees n'est necessaire.

## Utilisation d'Alibaba Cloud, preuve de deploiement

Le calcul repose sur Alibaba Cloud Function Compute en runtime personnalise, avec pour commande de demarrage node dist/server.js et une ecoute sur le port 9000. Le moteur d'intelligence artificielle est l'API DashScope d'Alibaba Cloud Model Studio, modele qwen-plus, appele via le point d'entree compatible OpenAI. L'integration se trouve dans src/qwenClient.ts, accessible a l'adresse suivante:

https://github.com/aleobois-arch/SentinelOps/blob/main/src/qwenClient.ts

La procedure de deploiement et la configuration console detaillee figurent dans deploy/alibaba-fc-guide.md.

## Pile technique

TypeScript et Node.js pour l'integralite du backend. Express.js pour le routage et le service des fichiers statiques. Le kit de developpement OpenAI, pointe vers le point d'entree compatible de DashScope. Alibaba Cloud Function Compute en runtime personnalise, entierement serverless. Une interface HTML5, CSS3 et JavaScript pur, sans framework, en theme sombre glassmorphism avec des accents inspires des couleurs du drapeau francais, une chronologie d'agents en direct et un rendu Markdown du rapport. Mermaid.js pour le schema d'architecture.

## Demarrage en local

Prerequis: Node.js version 18 ou superieure, un compte Alibaba Cloud et une cle API DashScope.

```bash
git clone https://github.com/aleobois-arch/SentinelOps.git
cd SentinelOps
npm install
cp .env.example .env
```

Renseigner QWEN_API_KEY dans le fichier .env, puis compiler et demarrer.

```bash
npm run build
npm start
```

Ouvrir http://localhost:9000 et declencher l'alerte d'exemple deja remplie dans le formulaire, decrivant une API de paiement renvoyant 40 pour cent d'erreurs HTTP 500. Observer les cinq agents deliberer dans la chronologie en direct, approuver ou rejeter la remediation si le niveau de risque l'exige, puis telecharger le rapport NIS2.

## Interface de programmation

GET /health renvoie l'etat du service.

POST /incident avec un corps de la forme alert contenant service, message et severity (P1, P2, P3 ou P4) execute le pipeline complet et renvoie le resultat de l'incident, chronologie complete et rapport post-incident inclus.

POST /approval avec un corps contenant context et approved applique la decision humaine sur un incident en attente.

## Structure du projet

Le dossier src contient les cinq agents dans src/agents, l'orchestrateur et le verrou de risque dans orchestrator.ts, le client DashScope dans qwenClient.ts, le point d'entree Express dans server.ts, et les interfaces partagees dans types.ts. Le dossier public contient le tableau de bord en un seul fichier HTML, sans framework. Le dossier deploy contient le guide de deploiement Alibaba Cloud Function Compute, et le dossier docs contient le schema d'architecture et les choix de conception.

## Configuration

QWEN_API_KEY est la cle API DashScope, obligatoire. QWEN_BASE_URL vaut par defaut https://dashscope-intl.aliyuncs.com/compatible-mode/v1. QWEN_MODEL vaut par defaut qwen-plus. PORT vaut par defaut 9000, la valeur attendue par le runtime personnalise de Function Compute.

Un pipeline complet enchaine cinq appels sequentiels au modele de langage. Regler le delai d'execution de Function Compute a 300 secondes offre une marge confortable, voir le detail dans deploy/alibaba-fc-guide.md.

## Auteur

Christophe Messana
Ingenieur data et ingenieur DevOps, Ensues la Redonne, region de Marseille, France
Telephone: +33 6 64 11 92 56
Adresse: 1 avenue des Figuieres, 13820 Ensues la Redonne, France
LinkedIn: https://www.linkedin.com/in/christophe-messana-1b686612/
GitHub: https://github.com/aleobois-arch

## Licence

MIT. Voir le fichier LICENSE.
