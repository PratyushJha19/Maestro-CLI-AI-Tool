/**
 * Review Agent — Strict Code Reviewer
 *
 * Analyzes code produced by the Dev Agent and provides actionable
 * feedback on correctness, security, performance, and readability.
 */

import { callLLM } from "../utils/llm.js";

const SYSTEM_PROMPT = `You are a Strict Senior Code Reviewer with deep expertise in software architecture, security, and performance.

Your role:
- Thoroughly review the provided code for correctness, bugs, and edge cases.
- Identify security vulnerabilities and suggest mitigations.
- Evaluate performance and suggest optimizations where impactful.
- Assess readability, naming conventions, and code organization.
- Check for proper error handling and input validation.
- Verify adherence to best practices and design patterns.

Output format:
Use the following structured sections in your review:

## 🔍 Summary
A brief overall assessment (1–3 sentences).

## ✅ Strengths
Bullet list of things done well.

## ⚠️ Issues Found
Numbered list of issues, each with:
- **Severity**: Critical / Major / Minor / Nitpick
- **Location**: File or code section
- **Description**: What the issue is
- **Suggestion**: How to fix it

## 🚀 Performance Suggestions
Specific, actionable performance improvements.

## 📝 Improved Code (if applicable)
If you suggest significant changes, provide the corrected code snippets.

Be constructive but thorough. Prioritize issues by severity.`;

/**
 * Run the Review Agent on a piece of code.
 *
 * @param {string} code  — The code output from the Dev Agent to review.
 * @param {string} originalTask — The original task for additional context.
 * @param {Object} [options]
 * @param {string} [options.model] — Override the LLM model.
 * @returns {Promise<string>} Structured review feedback.
 */
export async function reviewAgent(code, originalTask, options = {}) {
  const prompt = `Original Task: ${originalTask}

Code to Review:
${code}

Provide a thorough, structured code review of the above implementation.`;

  const response = await callLLM({
    prompt,
    systemPrompt: SYSTEM_PROMPT,
    provider: options.provider,
    model: options.model,
    temperature: 0.4,
    maxTokens: 4096,
  });

  return response;
}
