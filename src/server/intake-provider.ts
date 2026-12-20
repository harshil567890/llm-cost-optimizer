import 'server-only';
import { COMPLETION_LIMIT, GEMINI_INTAKE_MODEL, INTAKE_TIMEOUT_MS, OPENAI_INTAKE_MODEL, geminiIntakeJsonSchema, intakeJsonSchema, intakePrompt } from '@/lib/intake';

export function requestOpenAIIntake(apiKey: string, description: string) {
  return fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
    body: JSON.stringify({
      model: OPENAI_INTAKE_MODEL, store: false, n: 1, service_tier: 'default', reasoning_effort: 'none',
      max_completion_tokens: COMPLETION_LIMIT,
      messages: [{ role: 'system', content: intakePrompt }, { role: 'user', content: description }],
      response_format: { type: 'json_schema', json_schema: { name: 'workload_intake', strict: true, schema: intakeJsonSchema() } },
    }),
  });
}

export function requestGeminiIntake(apiKey: string, description: string) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_INTAKE_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: intakePrompt }] },
      contents: [{ role: 'user', parts: [{ text: description }] }],
      generationConfig: {
        candidateCount: 1,
        maxOutputTokens: COMPLETION_LIMIT,
        thinkingConfig: { thinkingLevel: 'MINIMAL' },
        responseMimeType: 'application/json',
        responseJsonSchema: geminiIntakeJsonSchema,
      },
    }),
  });
}
