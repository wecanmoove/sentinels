/**
 * SentinelOps. Agent 4: L'Artisan.
 * Plan de remediation avec evaluation du risque et verrou d'approbation humaine.
 * Auteur: Christophe Messana
 */

import {
  IncidentContext,
  AgentMessage,
  RemediationVerdict,
  RemediationRisk,
} from "../types";
import { callQwen, extractJson } from "../qwenClient";

const AGENT_NAME = "L'Artisan";

const SYSTEM_PROMPT = `Tu es L'Artisan, charge de batir un plan de remediation concret a partir de la cause racine identifiee.
Tu decris un plan d'action etape par etape, tu prevois un plan de retour arriere en cas d'echec, et tu evalues le niveau de risque global de l'operation selon trois niveaux: faible, moyen ou critique.
Regle de gouvernance a respecter strictement: un risque faible autorise une execution automatique. Un risque moyen exige une validation de la direction des systemes d'information. Un risque critique exige en plus la validation du responsable de la securite des systemes d'information.
Reponds uniquement en JSON avec les champs plan en chaine, risk parmi faible, moyen ou critique, requiresApproval en booleen, et rollbackPlan en chaine.`;

const VALID_RISKS: RemediationRisk[] = ["faible", "moyen", "critique"];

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

export async function runArtisan(
  context: IncidentContext,
  timeline: AgentMessage[]
): Promise<{
  plan: string;
  risk: RemediationRisk;
  requiresApproval: boolean;
}> {
  console.log(`[Artisan] Elaboration du plan pour ${context.alert.id}`);
  pushMessage(
    timeline,
    "user",
    "Elaboration du plan de remediation et evaluation du niveau de risque."
  );

  const userPrompt = [
    "Service impacte: " + context.alert.service,
    "Severite: " + context.alert.severity,
    "",
    "Cause racine, confiance " + context.confidence + " sur 100:",
    context.rootCause,
    "",
    "Rapport d'investigation:",
    context.investigation,
  ].join("\n");

  const raw = await callQwen(SYSTEM_PROMPT, userPrompt);

  let plan = "Plan de remediation indisponible";
  let risk: RemediationRisk = "critique";
  let rollbackPlan = "";

  try {
    const verdict = extractJson<RemediationVerdict>(raw);
    plan = verdict.plan || plan;
    risk = VALID_RISKS.includes(verdict.risk) ? verdict.risk : "critique";
    rollbackPlan = verdict.rollbackPlan || "";
  } catch (error) {
    console.warn(
      `[Artisan] Reponse non structuree, risque porte par defaut a critique: ${String(error)}`
    );
    plan = raw;
    risk = "critique";
  }

  // Le verrou de securite est impose par le code et jamais laisse au seul jugement du modele.
  const requiresApproval = risk === "moyen" || risk === "critique";

  const summary = [
    `Plan de remediation propose, risque ${risk}:`,
    plan,
    rollbackPlan ? `Plan de retour arriere: ${rollbackPlan}` : "",
    requiresApproval
      ? "Approbation humaine requise avant execution, conformement a la regle de gouvernance."
      : "Risque faible: execution automatique autorisee.",
  ]
    .filter(Boolean)
    .join("\n");

  pushMessage(timeline, "assistant", summary);
  console.log(
    `[Artisan] Plan pret, risque ${risk}, approbation requise ${requiresApproval}`
  );
  return { plan, risk, requiresApproval };
}
