/**
 * SentinelOps. Agent 1: La Vigie.
 * Reception et qualification de l'alerte selon la grille de severite ANSSI.
 * Auteur: Christophe Messana
 */

import { Alert, AgentMessage } from "../types";
import { callQwen } from "../qwenClient";

const AGENT_NAME = "La Vigie";

const SYSTEM_PROMPT = `Tu es La Vigie, agent de premiere ligne charge de qualifier une alerte de production des sa reception.
Ton travail consiste a confirmer le niveau de severite selon la grille ANSSI (P1 critique, P2 majeur, P3 modere, P4 mineur), a identifier avec precision le service ou composant touche, et a estimer le perimetre reel de l'impact en termes d'utilisateurs concernes, de revenu expose et de risque sur les engagements de service.
Tu produis une classification structuree, redigee en francais, sobre et directement exploitable par les equipes d'astreinte. Reponds au format JSON.`;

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

export async function runVigie(
  alert: Alert,
  timeline: AgentMessage[]
): Promise<string> {
  console.log(`[Vigie] Qualification de l'alerte ${alert.id}`);
  pushMessage(
    timeline,
    "user",
    `Alerte recue sur ${alert.service}, severite declaree ${alert.severity}. Qualification en cours.`
  );

  const classification = await callQwen(
    SYSTEM_PROMPT,
    JSON.stringify(alert, null, 2)
  );

  pushMessage(timeline, "assistant", classification);
  console.log(`[Vigie] Classification etablie pour ${alert.id}`);
  return classification;
}
