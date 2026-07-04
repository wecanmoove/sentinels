/**
 * SentinelOps - Shared TypeScript interfaces
 * Author: Christophe Messana
 */

export type Severity = "P1" | "P2" | "P3" | "P4";
export type RemediationRisk = "faible" | "moyen" | "critique";
export type IncidentStatus = "resolved" | "pending_approval" | "failed";

export interface Alert {
  id: string;
  service: string;          // e.g. "service-paiement"
  message: string;          // raw alert message in French
  timestamp: string;        // ISO 8601
  severity: Severity;       // ANSSI-style severity
}

export interface AgentMessage {
  agent: string;            // agent name in French
  role: "system" | "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface IncidentContext {
  alert: Alert;
  classification: string;
  investigation: string;
  rootCause: string;
  confidence: number;       // 0-100
  remediationPlan: string;
  remediationRisk: RemediationRisk;
  requiresApproval: boolean;
  approved: boolean;
  postIncidentReport: string;
  timeline: AgentMessage[];
}

export interface OrchestratorResult {
  incidentId: string;
  context: IncidentContext;
  status: IncidentStatus;
  durationMs: number;
}

export interface DiagnosticVerdict {
  rootCause: string;
  confidence: number;
  alternatives: string[];
}

export interface RemediationVerdict {
  plan: string;
  risk: RemediationRisk;
  requiresApproval: boolean;
  rollbackPlan: string;
}
