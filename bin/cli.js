#!/usr/bin/env node

/**
 * Maestro CLI — Entry Point
 *
 * A multi-agent AI orchestrator that coordinates Dev and Review agents
 * to collaboratively generate and refine production-quality code.
 *
 * Supports multiple LLM providers: OpenAI, Groq, Anthropic, Google Gemini.
 */

import { Command } from "commander";
import chalk from "chalk";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { orchestrate } from "../src/core/orchestrator.js";
import {
  resolveProvider,
  getSupportedProviders,
} from "../src/utils/llm.js";

// ── Load environment variables from project root ────────────────────────
// This ensures .env is found even when running `maestro` from another directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: resolve(__dirname, "..", ".env") });

// ── Branding ────────────────────────────────────────────────────────────
const BANNER = `
${chalk.cyan.bold("╔══════════════════════════════════════════════════╗")}
${chalk.cyan.bold("║")}  ${chalk.white.bold("🎼  Maestro CLI")}  ${chalk.gray("— Multi-Agent Code Orchestrator")}  ${chalk.cyan.bold("║")}
${chalk.cyan.bold("╚══════════════════════════════════════════════════╝")}
`;

// ── CLI Setup ───────────────────────────────────────────────────────────
const program = new Command();

program
  .name("maestro")
  .description(
    "Orchestrate multiple AI agents to collaborate on coding tasks.\n" +
      `Supported providers: ${getSupportedProviders().join(", ")}`
  )
  .version("1.0.0");

program
  .command("run")
  .description("Run a coding task through the Dev → Review agent pipeline.")
  .argument("<task>", "The coding task to execute (wrap in quotes)")
  .option("-s, --save", "Save the full report to a markdown file in ./output")
  .option(
    "-p, --provider <provider>",
    "LLM provider to use (openai, groq, anthropic, gemini)"
  )
  .option(
    "-m, --model <model>",
    "Override the LLM model (uses provider default if omitted)"
  )
  .option(
    "-o, --output <dir>",
    "Directory to write generated code files (default: current directory)"
  )
  .option(
    "--no-write",
    "Don't write code files to disk (terminal output only)"
  )
  .action(async (task, options) => {
    console.log(BANNER);

    // ── Validate provider & API key ─────────────────────────────────
    try {
      const { config } = resolveProvider(options.provider);
      console.log(
        chalk.gray(`  Provider: ${config.name}`) +
          (options.model
            ? chalk.gray(`  •  Model: ${options.model}`)
            : chalk.gray(`  •  Model: ${config.defaultModel} (default)`)) +
          "\n"
      );
    } catch (error) {
      console.error(
        chalk.red.bold("\n  ✖  Configuration Error:\n") +
          chalk.red(`     ${error.message}\n`) +
          chalk.gray("\n     See .env.example for reference.\n")
      );
      process.exit(1);
    }

    try {
      await orchestrate(task, {
        save: options.save ?? false,
        model: options.model,
        provider: options.provider,
        output: options.output,
        noWrite: !options.write,
      });
    } catch (error) {
      console.error(
        chalk.red.bold("\n  ✖  An unexpected error occurred:\n"),
        chalk.red(`     ${error.message}\n`)
      );
      process.exit(1);
    }
  });

// ── Parse arguments ─────────────────────────────────────────────────────
program.parse(process.argv);

// Show help if no arguments provided
if (!process.argv.slice(2).length) {
  console.log(BANNER);
  program.outputHelp();
}
