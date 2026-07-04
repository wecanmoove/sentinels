/**
 * SentinelOps. Agent 2: Le Limier.
 * Investigation forensique en lecture seule sur les journaux et le contexte de deploiement.
 * Auteur: Christophe Messana
 */

import { IncidentContext, AgentMessage } from "../types";
import { callQwen } from "../qwenClient";

const AGENT_NAME = "Le Limier";

const SYSTEM_PROMPT = `Tu es Le Limier, agent d'investigation. Tu remontes la piste d'un incident de production en croisant journaux applicatifs, indicateurs de performance et historique de deploiement.
Tu reperes les anomalies significatives, tu etablis une correlation avec les changements recents en production, et tu identifies les services en aval susceptibles d'etre affectes en cascade.
Tu ne touches a rien. Ton acces est strictement en lecture. Tu genere des extraits de journaux plausibles et coherents avec l'incident pour etayer ton rapport, redige en francais et pret a etre relu par un humain.`;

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

export async function runLimier(
  context: IncidentContext,
  timeline: AgentMessage[]
): Promise<string> {
  console.log(`[Limier] Investigation sur ${context.alert.service}`);
  pushMessage(
    timeline,
    "user",
    `Investigation forensique demandee sur ${context.alert.service}, en lecture seule.`
  );

  const userPrompt = [
    "Alerte:",
    JSON.stringify(context.alert, null, 2),
    "",
    "Classification etablie par La Vigie:",
    context.classification,
    "",
    "Produis le rapport d'investigation.",
  ].join("\n");

  const investigation = await callQwen(SYSTEM_PROMPT, userPrompt);

  pushMessage(timeline, "assistant", investigation);
  console.log(`[Limier] Rapport d'investigation pret`);
  return investigation;
}
