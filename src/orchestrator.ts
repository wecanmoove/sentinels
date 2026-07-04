/**
 * SentinelOps. Orchestrateur.
 * Pilote le pipeline des cinq agents pour un incident donne et impose
 * le point de controle humain avant toute remediation risquee.
 * Auteur: Christophe Messana
 */

import {
  Alert,
  IncidentContext,
  OrchestratorResult,
  AgentMessage,
} from "./types";
import { runVigie } from "./agents/vigie";
import { runLimier } from "./agents/limier";
import { runDiagnosticien } from "./agents/diagnosticien";
import { runArtisan } from "./agents/artisan";
import { runGreffier } from "./agents/greffier";

function emptyContext(alert: Alert): IncidentContext {
  return {
    alert,
    classification: "",
    investigation: "",
    rootCause: "",
    confidence: 0,
    remediationPlan: "",
    remediationRisk: "critique",
    requiresApproval: true,
    approved: false,
    postIncidentReport: "",
    timeline: [],
  };
}

function pushSystem(timeline: AgentMessage[], content: string): void {
  timeline.push({
    agent: "Orchestrateur",
    role: "system",
    content,
    timestamp: new Date().toISOString(),
  });
}

export async function runOrchestrator(
  alert: Alert
): Promise<OrchestratorResult> {
  const startedAt = Date.now();
  const incidentId = "INC-" + Date.now();
  const context = emptyContext(alert);

  console.log(`[Orchestrator] Incident ${incidentId} ouvert pour ${alert.service}`);
  pushSystem(
    context.timeline,
    `Incident ${incidentId} ouvert. Pipeline SentinelOps demarre avec cinq agents.`
  );

  try {
    console.log(`[Orchestrator] Etape 1 sur 5, La Vigie`);
    context.classification = await runVigie(alert, context.timeline);

    console.log(`[Orchestrator] Etape 2 sur 5, Le Limier`);
    context.investigation = await runLimier(context, context.timeline);

    console.log(`[Orchestrator] Etape 3 sur 5, Le Diagnosticien`);
    const verdict = await runDiagnosticien(context, context.timeline);
    context.rootCause = verdict.rootCause;
    context.confidence = verdict.confidence;

    console.log(`[Orchestrator] Etape 4 sur 5, L'Artisan`);
    const remediation = await runArtisan(context, context.timeline);
    context.remediationPlan = remediation.plan;
    context.remediationRisk = remediation.risk;
    context.requiresApproval = remediation.requiresApproval;

    let status: OrchestratorResult["status"];

    if (context.requiresApproval) {
      context.approved = false;
      status = "pending_approval";
      pushSystem(
        context.timeline,
        `Point de controle humain declenche. Risque ${context.remediationRisk}. Execution suspendue en attente de validation` +
          (context.remediationRisk === "critique"
            ? " du responsable de la securite et de la direction des systemes d'information."
            : " de la direction des systemes d'information.")
      );
      console.log(
        `[Orchestrator] Approbation humaine requise, risque ${context.remediationRisk}`
      );
    } else {
      context.approved = true;
      status = "resolved";
      pushSystem(
        context.timeline,
        "Remediation executee automatiquement, le risque etant qualifie de faible."
      );
      console.log(`[Orchestrator] Remediation executee automatiquement`);
    }

    console.log(`[Orchestrator] Etape 5 sur 5, Le Greffier`);
    context.postIncidentReport = await runGreffier(
      context,
      context.timeline
    );

    const durationMs = Date.now() - startedAt;
    pushSystem(
      context.timeline,
      `Pipeline termine en ${Math.round(durationMs / 1000)} secondes. Statut final: ${status}.`
    );
    console.log(
      `[Orchestrator] Incident ${incidentId} termine en ${durationMs} ms, statut ${status}`
    );

    return { incidentId, context, status, durationMs };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Orchestrator] Echec du pipeline: ${message}`);
    pushSystem(context.timeline, `Echec du pipeline. ${message}`);
    return {
      incidentId,
      context,
      status: "failed",
      durationMs: Date.now() - startedAt,
    };
  }
}

/**
 * Applique la decision humaine sur un incident en attente. Le contexte
 * complet est renvoye par le client, ce qui laisse le backend sans etat
 * et pleinement compatible avec l'execution serverless a la demande.
 */
export function applyHumanDecision(
  context: IncidentContext,
  approved: boolean
): IncidentContext {
  const updated: IncidentContext = { ...context, approved };
  if (approved) {
    pushSystem(
      updated.timeline,
      "Approbation recue. Remediation executee sous supervision humaine."
    );
  } else {
    pushSystem(
      updated.timeline,
      "Remediation rejetee par l'operateur humain. Incident escalade en traitement manuel."
    );
  }
  return updated;
}
