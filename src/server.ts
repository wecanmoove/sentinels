/**
 * SentinelOps - HTTP server entry point
 * Express.js server designed for Alibaba Cloud Function Compute
 * (Custom Runtime) and local development.
 * Author: Christophe Messana
 */

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import path from "path";
import * as dotenv from "dotenv";
import { Alert, IncidentContext } from "./types";
import { runOrchestrator, applyHumanDecision } from "./orchestrator";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 9000;

// Middleware: CORS open for the hackathon demo, JSON parsing,
// request logging.
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "1mb" }));
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[Server] ${req.method} ${req.path}`);
  next();
});

// Static frontend
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "SentinelOps",
    runtime: "Alibaba Cloud Function Compute (Custom Runtime)",
    model: process.env.QWEN_MODEL || "qwen-plus",
  });
});

/**
 * POST /incident
 * Body: { alert: Alert }
 * Runs the full 5-agent pipeline and returns the OrchestratorResult.
 */
app.post("/incident", async (req: Request, res: Response) => {
  try {
    const body = req.body as { alert?: Partial<Alert> };
    const input = body?.alert;

    if (!input || !input.service || !input.message) {
      res.status(400).json({
        error:
          "Corps invalide. Attendu: { alert: { service, message, severity } }",
      });
      return;
    }

    const alert: Alert = {
      id: input.id || "ALT-" + Date.now(),
      service: String(input.service),
      message: String(input.message),
      timestamp: input.timestamp || new Date().toISOString(),
      severity:
        input.severity === "P1" ||
        input.severity === "P2" ||
        input.severity === "P3" ||
        input.severity === "P4"
          ? input.severity
          : "P3",
    };

    const result = await runOrchestrator(alert);
    res.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Server] /incident failed: ${message}`);
    res.status(500).json({ error: message });
  }
});

/**
 * POST /approval
 * Body: { context: IncidentContext, approved: boolean }
 * Applies the human-in-the-loop decision on a pending incident.
 * Stateless by design: the client returns the full context, which is
 * the natural pattern for a scale-to-zero serverless backend.
 */
app.post("/approval", (req: Request, res: Response) => {
  try {
    const body = req.body as {
      context?: IncidentContext;
      approved?: boolean;
    };
    if (!body?.context || typeof body.approved !== "boolean") {
      res.status(400).json({
        error: "Corps invalide. Attendu: { context, approved: boolean }",
      });
      return;
    }

    const updated = applyHumanDecision(body.context, body.approved);
    res.json({
      status: body.approved ? "resolved" : "failed",
      context: updated,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Server] /approval failed: ${message}`);
    res.status(500).json({ error: message });
  }
});

// Alibaba Cloud Function Compute (Custom Runtime) runs this file with
// "node dist/server.js" and routes HTTP traffic to the port below.
// The same entry point works unchanged for local development.
app.listen(PORT, () => {
  console.log(`[Server] SentinelOps listening on port ${PORT}`);
  console.log(
    `[Server] Qwen endpoint: ${
      process.env.QWEN_BASE_URL ||
      "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
    }`
  );
});

export default app;
