/**
 * LLM Utility — Multi-Provider Chat Completion Client
 *
 * Supports OpenAI, Groq, Anthropic (Claude), and Google Gemini.
 * Each provider has its own adapter that handles API format differences.
 * Includes retry logic, error handling, and response extraction.
 */

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1500;

// ── Provider Registry ────────────────────────────────────────────────────
// Each provider defines: env key name, base URL, default model,
// and functions to build the request and extract the response.

const PROVIDERS = {
  openai: {
    name: "OpenAI",
    envKey: "OPENAI_API_KEY",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    buildRequest: openaiRequest,
    extractContent: openaiExtract,
  },
  groq: {
    name: "Groq",
    envKey: "GROQ_API_KEY",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    buildRequest: openaiRequest, // Groq uses OpenAI-compatible format
    extractContent: openaiExtract,
  },
  anthropic: {
    name: "Anthropic (Claude)",
    envKey: "ANTHROPIC_API_KEY",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-sonnet-4-20250514",
    buildRequest: anthropicRequest,
    extractContent: anthropicExtract,
  },
  gemini: {
    name: "Google Gemini",
    envKey: "GEMINI_API_KEY",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-2.0-flash",
    buildRequest: geminiRequest,
    extractContent: geminiExtract,
  },
};

/**
 * Get the list of supported provider names.
 * @returns {string[]}
 */
export function getSupportedProviders() {
  return Object.keys(PROVIDERS);
}

/**
 * Get the display name and default model for a provider.
 * @param {string} providerKey
 * @returns {{ name: string, defaultModel: string, envKey: string }}
 */
export function getProviderInfo(providerKey) {
  const provider = PROVIDERS[providerKey];
  if (!provider) return null;
  return {
    name: provider.name,
    defaultModel: provider.defaultModel,
    envKey: provider.envKey,
  };
}

/**
 * Resolve which provider to use based on explicit choice or available env keys.
 * Priority: explicit --provider flag → MAESTRO_PROVIDER env → first available key.
 *
 * @param {string} [explicit] — Provider name passed via CLI flag.
 * @returns {{ key: string, config: Object, apiKey: string }}
 */
export function resolveProvider(explicit) {
  // 1. Explicit provider
  const providerKey = explicit || process.env.MAESTRO_PROVIDER || null;

  if (providerKey) {
    const normalized = providerKey.toLowerCase();
    const config = PROVIDERS[normalized];
    if (!config) {
      throw new Error(
        `Unknown provider "${providerKey}". Supported: ${Object.keys(PROVIDERS).join(", ")}`
      );
    }
    const apiKey = process.env[config.envKey];
    if (!apiKey) {
      throw new Error(
        `Provider "${config.name}" requires ${config.envKey} to be set.\n` +
          `     Set it in your .env file or export it as an environment variable.`
      );
    }
    return { key: normalized, config, apiKey };
  }

  // 2. Auto-detect: find the first provider with a configured API key
  for (const [key, config] of Object.entries(PROVIDERS)) {
    const apiKey = process.env[config.envKey];
    if (apiKey) {
      return { key, config, apiKey };
    }
  }

  // 3. No provider found
  throw new Error(
    "No API key found. Set one of the following in your .env file:\n" +
      Object.entries(PROVIDERS)
        .map(([key, cfg]) => `     • ${cfg.envKey}  (${cfg.name})`)
        .join("\n")
  );
}

/**
 * Call an LLM provider's API.
 *
 * @param {Object}   options
 * @param {string}   options.prompt        — The user prompt to send.
 * @param {string}   [options.systemPrompt] — Optional system-level instruction.
 * @param {string}   [options.provider]    — Provider key (openai, groq, anthropic, gemini).
 * @param {string}   [options.model]       — Model identifier (uses provider default if omitted).
 * @param {number}   [options.temperature] — Sampling temperature (default: 0.7).
 * @param {number}   [options.maxTokens]   — Maximum tokens in the response (default: 4096).
 * @returns {Promise<string>} The assistant's reply content.
 */
export async function callLLM({
  prompt,
  systemPrompt = "",
  provider: providerKey,
  model,
  temperature = 0.7,
  maxTokens = 4096,
} = {}) {
  const { config, apiKey } = resolveProvider(providerKey);

  // Use explicit model → env override → provider default
  const resolvedModel = model || process.env.MAESTRO_MODEL || config.defaultModel;

  const { url, fetchOptions } = config.buildRequest({
    apiKey,
    baseUrl: config.baseUrl,
    model: resolvedModel,
    prompt,
    systemPrompt,
    temperature,
    maxTokens,
  });

  let lastError;

  for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
    try {
      const response = await fetch(url, fetchOptions);

      // ── Handle HTTP errors ──────────────────────────────────────
      if (!response.ok) {
        const errorBody = await response.text();
        let detail;
        try {
          const parsed = JSON.parse(errorBody);
          detail =
            parsed?.error?.message || parsed?.message || errorBody;
        } catch {
          detail = errorBody;
        }
        throw new Error(
          `${config.name} API returned ${response.status}: ${detail}`
        );
      }

      const data = await response.json();
      const content = config.extractContent(data);

      if (!content) {
        throw new Error(
          `${config.name} response did not contain expected content. Raw: ` +
            JSON.stringify(data).slice(0, 300)
        );
      }

      return content.trim();
    } catch (error) {
      lastError = error;

      // Don't retry on auth errors
      if (error.message.includes("401") || error.message.includes("403")) {
        throw error;
      }

      if (attempt <= MAX_RETRIES) {
        await sleep(RETRY_DELAY_MS * attempt);
      }
    }
  }

  throw new Error(
    `LLM call failed after ${MAX_RETRIES + 1} attempts. Last error: ${lastError.message}`
  );
}

// ══════════════════════════════════════════════════════════════════════════
// Provider Adapters — Request Builders
// ══════════════════════════════════════════════════════════════════════════

/**
 * OpenAI / Groq request builder (OpenAI-compatible format).
 */
function openaiRequest({ apiKey, baseUrl, model, prompt, systemPrompt, temperature, maxTokens }) {
  const messages = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: prompt });

  return {
    url: `${baseUrl}/chat/completions`,
    fetchOptions: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
    },
  };
}

/**
 * Anthropic (Claude) request builder.
 * Uses x-api-key header and a different body format.
 */
function anthropicRequest({ apiKey, baseUrl, model, prompt, systemPrompt, temperature, maxTokens }) {
  const body = {
    model,
    max_tokens: maxTokens,
    temperature,
    messages: [{ role: "user", content: prompt }],
  };

  // Anthropic uses a top-level "system" field, not a system message
  if (systemPrompt) {
    body.system = systemPrompt;
  }

  return {
    url: `${baseUrl}/messages`,
    fetchOptions: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    },
  };
}

/**
 * Google Gemini request builder.
 * Uses API key as query param and a completely different body structure.
 */
function geminiRequest({ apiKey, baseUrl, model, prompt, systemPrompt, temperature, maxTokens }) {
  const contents = [];

  // Gemini uses systemInstruction for system prompts
  const body = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
  };

  if (systemPrompt) {
    body.systemInstruction = {
      parts: [{ text: systemPrompt }],
    };
  }

  return {
    url: `${baseUrl}/models/${model}:generateContent?key=${apiKey}`,
    fetchOptions: {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  };
}

// ══════════════════════════════════════════════════════════════════════════
// Provider Adapters — Response Extractors
// ══════════════════════════════════════════════════════════════════════════

/** Extract content from OpenAI / Groq response. */
function openaiExtract(data) {
  return data?.choices?.[0]?.message?.content || null;
}

/** Extract content from Anthropic response. */
function anthropicExtract(data) {
  // Anthropic returns content as an array of blocks
  const blocks = data?.content;
  if (!Array.isArray(blocks)) return null;
  return blocks
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

/** Extract content from Google Gemini response. */
function geminiExtract(data) {
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

// ── Helpers ───────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
