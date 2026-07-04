# Architecture de SentinelOps

SentinelOps est un pipeline multi agents entierement sans etat, execute en serverless. Une seule requete HTTP declenche une chaine de cinq agents Qwen qui qualifient, investiguent, diagnostiquent, planifient et documentent un incident de production, avec un point de controle humain obligatoire avant toute remediation risquee.

## Schema du systeme

```mermaid
flowchart TB
    subgraph Client["Navigateur, tableau de bord glassmorphism en francais"]
        UI[index.html : formulaire d'alerte, journal des agents en direct, lecteur de rapport]
    end

    subgraph Alibaba["Alibaba Cloud"]
        subgraph FC["Function Compute, runtime personnalise Node.js"]
            SRV[Serveur Express, src/server.ts]
            ORC[Orchestrateur, src/orchestrator.ts]
            A1[La Vigie, qualification ANSSI]
            A2[Le Limier, investigation forensique]
            A3[Le Diagnosticien, cause racine et confiance]
            A4[L'Artisan, plan de remediation et risque]
            A5[Le Greffier, rapport NIS2 et ANSSI]
        end
        DS[API DashScope, modele qwen-plus, point d'entree compatible OpenAI]
    end

    HUMAIN[Operateur humain, direction des systemes d'information ou responsable de la securite]

    UI -- "POST /incident avec l'alerte" --> SRV
    SRV --> ORC
    ORC --> A1 --> A2 --> A3 --> A4
    A4 -- "risque faible, execution automatique" --> A5
    A4 -- "risque moyen ou critique, mise en pause" --> HUMAIN
    HUMAIN -- "POST /approval avec la decision" --> SRV
    A5 --> ORC
    A1 & A2 & A3 & A4 & A5 -- "appel chat.completions" --> DS
    ORC -- "resultat JSON de l'incident" --> UI
```

## Deroule d'une requete

Le navigateur envoie une alerte via POST /incident, composee du service concerne, du message et de la severite ANSSI. L'orchestrateur ouvre un incident identifie par un horodatage et fait executer les agents dans l'ordre, en consignant chaque question et chaque reponse dans une chronologie partagee.

La Vigie confirme la severite et delimite le perimetre de l'impact. Le Limier produit un rapport forensique en lecture seule, s'appuyant sur les journaux, les indicateurs et l'historique de deploiement recent. Le Diagnosticien renvoie un verdict structure en JSON: cause racine, score de confiance de 0 a 100, hypotheses alternatives. L'Artisan renvoie un plan de remediation, un plan de retour arriere et un niveau de risque. Le verrou d'approbation est impose par le code et non par le prompt: tout risque moyen ou critique force la valeur requiresApproval a vrai, quelle que soit la reponse du modele.

Si le risque est faible, la remediation est executee automatiquement. Si le risque est moyen ou critique, le pipeline se met en pause avec le statut pending_approval et le tableau de bord affiche le panneau d'approbation. Le Greffier redige systematiquement un rapport post-incident complet conforme NIS2 et ANSSI, y compris dans l'etat en attente, afin que la personne qui approuve dispose d'un rapport deja finalise pour prendre sa decision.

La decision humaine est transmise via POST /approval. Le client renvoie le contexte complet de l'incident, ce qui laisse le backend entierement sans etat et parfaitement adapte a une execution serverless capable de redescendre a zero instance entre deux incidents.

## Choix de conception

Absence d'etat par construction. Aucune base de donnees n'est necessaire puisque le contexte de l'incident voyage dans les charges utiles HTTP. Function Compute peut redescendre a zero entre deux incidents et redemarrer a froid sans conserver le moindre etat.

Le verrou de securite vit dans le code, pas dans le prompt. La regle d'approbation (risque moyen ou critique implique une approbation humaine) est appliquee par une condition TypeScript dans artisan.ts, de sorte qu'un modele qui se tromperait ne pourrait jamais contourner le point de controle humain.

Analyse JSON tolerante aux erreurs. Les reponses de Qwen sont analysees par un extracteur tolerant qui retire les balises markdown eventuelles et retombe sur des valeurs prudentes en cas de reponse mal formee, avec un risque par defaut fixe a critique. Echouer prudemment signifie toujours renforcer le controle humain plutot que le reduire.

Un seul modele, cinq roles distincts. Les cinq agents partagent le meme modele qwen-plus via le point d'entree compatible OpenAI de DashScope, et ne se differencient que par leur prompt systeme redige en francais. Ce choix garde le budget de tokens previsible et le pipeline facile a ajuster.
