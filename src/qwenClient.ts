/**
 * SentinelOps - Qwen client (Alibaba Cloud DashScope, OpenAI-compatible mode)
 * Author: Christophe Messana
 */

import OpenAI from "openai";
import * as dotenv from "dotenv";

dotenv.config();

const BASE_URL =
  process.env.QWEN_BASE_URL ||
  "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";

const MODEL = process.env.QWEN_MODEL || "qwen-plus";

const client = new OpenAI({
  baseURL: BASE_URL,
  apiKey: process.env.QWEN_API_KEY || "missing-api-key",
});

/**
 * Calls the Qwen model on Alibaba Cloud DashScope and returns the
 * assistant text. Throws a descriptive error when the call fails so
 * the orchestrator can mark the incident as "failed".
 */
export async function callQwen(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const startedAt = Date.now();
  console.log(`[QwenClient] Calling ${MODEL} via ${BASE_URL}`);

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      max_tokens: 2048,
      temperature: 0.3,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const content = completion.choices?.[0]?.message?.content;
    if (!content || content.trim().length === 0) {
      throw new Error("Empty response received from Qwen");
    }

    console.log(
      `[QwenClient] Response received in ${Date.now() - startedAt}ms ` +
        `(${content.length} chars)`
    );
    return content.trim();
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : String(error);
    console.error(`[QwenClient] Qwen call failed: ${message}`);
    throw new Error(
      `Appel au moteur Qwen (DashScope) impossible: ${message}. ` +
        `Verifiez QWEN_API_KEY et la connectivite reseau vers Alibaba Cloud.`
    );
  }
}

/**
 * Extracts the first JSON object found in a model response.
 * Qwen sometimes wraps JSON in markdown fences; this helper makes
 * parsing resilient for Le Diagnosticien and L'Artisan agents.
 */
export function extractJson<T>(raw: string): T {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model response");
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}
