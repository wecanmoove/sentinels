/**
 * SentinelOps. Agent 3: Le Diagnosticien.
 * Analyse de cause racine avec score de confiance.
 * Auteur: Christophe Messana
 */

import { IncidentContext, AgentMessage, DiagnosticVerdict } from "../types";
import { callQwen, extractJson } from "../qwenClient";

const AGENT_NAME = "Le Diagnosticien";

const SYSTEM_PROMPT = `Tu es Le Diagnosticien, charge d'etablir la cause racine d'un incident a partir du rapport d'investigation qui t'est transmis.
Tu formules la cause racine la plus probable, tu lui attribues un score de confiance de 0 a 100, et tu listes les hypotheses alternatives qui restent plausibles si la piste principale s'avere fausse.
Reponds uniquement en JSON avec les champs rootCause en chaine de caracteres, confidence en nombre entre 0 et 100, et alternatives en tableau de chaines.`;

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

export async function runDiagnosticien(
  context: IncidentContext,
  timeline: AgentMessage[]
): Promise<{ rootCause: string; confidence: number }> {
  console.log(`[Diagnosticien] Analyse de cause racine pour ${context.alert.id}`);
  pushMessage(
    timeline,
    "user",
    "Analyse de cause racine lancee sur la base du rapport d'investigation."
  );

  const userPrompt = [
    "Alerte:",
    JSON.stringify(context.alert, null, 2),
    "",
    "Classification:",
    context.classification,
    "",
    "Rapport d'investigation:",
    context.investigation,
  ].join("\n");

  const raw = await callQwen(SYSTEM_PROMPT, userPrompt);

  let rootCause = "Cause racine indeterminee";
  let confidence = 0;
  let alternatives: string[] = [];

  try {
    const verdict = extractJson<DiagnosticVerdict>(raw);
    rootCause = verdict.rootCause || rootCause;
    confidence = Math.max(0, Math.min(100, Number(verdict.confidence) || 0));
    alternatives = Array.isArray(verdict.alternatives)
      ? verdict.alternatives
      : [];
  } catch (error) {
    console.warn(
      `[Diagnosticien] Reponse non structuree, repli sur le texte brut: ${String(error)}`
    );
    rootCause = raw;
    confidence = 50;
  }

  const summary = [
    `Cause racine retenue, confiance ${confidence} sur 100: ${rootCause}`,
    alternatives.length > 0
      ? `Hypotheses alternatives envisagees: ${alternatives.join(" / ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  pushMessage(timeline, "assistant", summary);
  console.log(`[Diagnosticien] Analyse terminee, confiance ${confidence}`);
  return { rootCause, confidence };
}
