/**
 * Dev Agent — Senior Software Engineer
 *
 * Generates clean, production-ready code for a given task.
 * Follows best practices including proper structure, comments,
 * error handling, and idiomatic patterns.
 */

import { callLLM } from "../utils/llm.js";

const SYSTEM_PROMPT = `You are a Senior Software Engineer with 15+ years of experience building production systems.

Your role:
- Generate clean, production-ready code for the given task.
- Follow industry best practices, SOLID principles, and clean architecture.
- Include clear, meaningful comments that explain *why*, not *what*.
- Use proper error handling and input validation.
- Write idiomatic code in the most appropriate language for the task.
- Structure the output logically with clear file/section separators when applicable.
- Prioritize readability, maintainability, and performance.

Output format:
- Present the code in well-formatted code blocks with language tags.
- If multiple files are needed, clearly label each one.
- Include a brief explanation of architectural decisions at the top.
- Do NOT include unnecessary boilerplate or placeholder code.`;

/**
 * Run the Dev Agent on a given task.
 *
 * @param {string} task  — Natural-language description of the coding task.
 * @param {Object} [options]
 * @param {string} [options.model] — Override the LLM model.
 * @returns {Promise<string>} Generated code and explanation.
 */
export async function devAgent(task, options = {}) {
  const prompt = `Task: ${task}\n\nGenerate complete, production-ready code for the above task. Include all necessary files, imports, and configurations.`;

  const response = await callLLM({
    prompt,
    systemPrompt: SYSTEM_PROMPT,
    provider: options.provider,
    model: options.model,
    temperature: 0.6,
    maxTokens: 4096,
  });

  return response;
}
