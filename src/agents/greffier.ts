/**
 * SentinelOps. Agent 5: Le Greffier.
 * Redaction du rapport post-incident conforme NIS2 et aux pratiques ANSSI.
 * Auteur: Christophe Messana
 */

import { IncidentContext, AgentMessage } from "../types";
import { callQwen } from "../qwenClient";

const AGENT_NAME = "Le Greffier";

const SYSTEM_PROMPT = `Tu es Le Greffier, redacteur du rapport post-incident. Ce document doit repondre aux exigences de la directive europeenne NIS2 et aux pratiques recommandees par l'ANSSI en France.
Ton rapport comprend un resume executif destine a la direction, une chronologie detaillee de l'incident, l'analyse de cause racine validee, les actions de remediation appliquees, les mesures preventives recommandees pour eviter la recidive, une evaluation de l'exposition RGPD si des donnees personnelles sont concernees, une conclusion sur l'obligation ou non de notification a l'ANSSI avec le delai applicable, et enfin les indicateurs cles de l'incident: delai moyen de detection, delai moyen de resolution, et duree d'indisponibilite du service.
Le rapport est redige en francais, dans un registre professionnel, au format Markdown, pret a etre transmis a la direction des systemes d'information, au responsable de la securite, ou a une autorite de controle.`;

function pushMessage(
  timeline: AgentMessage[],
  role: AgentMessage["role"],
  content: string
): void {
  timeline.push({
    agent: AGENT_NAME,
    role,
    content,
    timestamp: new Date().toISOString(),
  });
}

export async function runGreffier(
  context: IncidentContext,
  timeline: AgentMessage[]
): Promise<string> {
  console.log(`[Greffier] Redaction du rapport pour ${context.alert.id}`);
  pushMessage(
    timeline,
    "user",
    "Redaction du rapport post-incident conforme NIS2 et ANSSI."
  );

  const userPrompt = [
    "Contexte complet de l'incident.",
    "",
    "Alerte:",
    JSON.stringify(context.alert, null, 2),
    "",
    "Classification:",
    context.classification,
    "",
    "Investigation:",
    context.investigation,
    "",
    `Cause racine, confiance ${context.confidence} sur 100:`,
    context.rootCause,
    "",
    `Plan de remediation, risque ${context.remediationRisk}:`,
    context.remediationPlan,
    "",
    `Statut d'approbation: ${
      context.approved
        ? "approuve et execute"
        : "en attente d'approbation humaine"
    }`,
  ].join("\n");

  const report = await callQwen(SYSTEM_PROMPT, userPrompt);

  pushMessage(
    timeline,
    "assistant",
    "Rapport post-incident finalise et disponible au telechargement."
  );
  console.log(`[Greffier] Rapport pret, ${report.length} caracteres`);
  return report;
}
