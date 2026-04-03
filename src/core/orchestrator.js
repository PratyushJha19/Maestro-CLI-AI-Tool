/**
 * Orchestrator — Multi-Agent Pipeline Controller
 *
 * Coordinates the Dev → Review agent pipeline:
 * 1. Accepts a coding task from the CLI
 * 2. Routes it to the Dev Agent for code generation
 * 3. Passes the generated code to the Review Agent
 * 4. Extracts code blocks and writes them as real files
 * 5. Formats and presents the combined output
 * 6. Optionally saves the full report to a file
 */

import chalk from "chalk";
import ora from "ora";
import { resolve } from "node:path";
import { devAgent } from "../agents/devAgent.js";
import { reviewAgent } from "../agents/reviewAgent.js";
import { saveOutput } from "../utils/fileWriter.js";
import {
  extractFiles,
  writeExtractedFiles,
  printFilesSummary,
} from "../utils/fileParser.js";

// ── Visual Constants ────────────────────────────────────────────────────
const DIVIDER = chalk.gray("─".repeat(60));
const SECTION_BREAK = "\n" + chalk.gray("═".repeat(60)) + "\n";

/**
 * Run the full orchestration pipeline.
 *
 * @param {string} task    — The coding task description.
 * @param {Object} options — CLI options (save, model, provider, output, noWrite).
 */
export async function orchestrate(task, options = {}) {
  const startTime = Date.now();

  // ── Header ──────────────────────────────────────────────────────────
  console.log(DIVIDER);
  console.log(chalk.cyan.bold("  📋  Task:"), chalk.white(task));
  console.log(DIVIDER);
  console.log(chalk.gray("  Agents: Dev → Review"));
  console.log(DIVIDER + "\n");

  // ── Phase 1: Dev Agent ──────────────────────────────────────────────
  const devSpinner = ora({
    text: chalk.cyan("Dev Agent is generating code…"),
    spinner: "dots12",
    color: "cyan",
  }).start();

  let devOutput;
  try {
    devOutput = await devAgent(task, { model: options.model, provider: options.provider });
    devSpinner.succeed(chalk.cyan.bold("Dev Agent — Complete"));
  } catch (error) {
    devSpinner.fail(chalk.red.bold("Dev Agent — Failed"));
    throw new Error(`Dev Agent error: ${error.message}`);
  }

  // ── Display Dev Output ──────────────────────────────────────────────
  console.log(SECTION_BREAK);
  console.log(chalk.cyan.bold("  🛠️   DEV AGENT OUTPUT"));
  console.log(SECTION_BREAK);
  console.log(chalk.green(devOutput));
  console.log();

  // ── Phase 2: Review Agent ──────────────────────────────────────────
  const reviewSpinner = ora({
    text: chalk.yellow("Review Agent is analyzing the code…"),
    spinner: "dots12",
    color: "yellow",
  }).start();

  let reviewOutput;
  try {
    reviewOutput = await reviewAgent(devOutput, task, { model: options.model, provider: options.provider });
    reviewSpinner.succeed(chalk.yellow.bold("Review Agent — Complete"));
  } catch (error) {
    reviewSpinner.fail(chalk.red.bold("Review Agent — Failed"));
    throw new Error(`Review Agent error: ${error.message}`);
  }

  // ── Display Review Output ──────────────────────────────────────────
  console.log(SECTION_BREAK);
  console.log(chalk.cyan.bold("  🔍  REVIEW AGENT FEEDBACK"));
  console.log(SECTION_BREAK);
  console.log(chalk.yellow(reviewOutput));
  console.log();

  // ── Summary ─────────────────────────────────────────────────────────
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(DIVIDER);
  console.log(
    chalk.gray(`  ⏱  Completed in ${elapsed}s  •  `) +
      chalk.green("Dev ✓") +
      chalk.gray("  →  ") +
      chalk.yellow("Review ✓")
  );
  console.log(DIVIDER);

  // ── Write code files to disk ───────────────────────────────────────
  if (!options.noWrite) {
    const fileSpinner = ora({
      text: chalk.magenta("Extracting and writing code files…"),
      spinner: "dots12",
      color: "magenta",
    }).start();

    try {
      const extracted = extractFiles(devOutput);

      if (extracted.length === 0) {
        fileSpinner.warn(
          chalk.yellow("No code files detected in the output. Use --save to save the raw output.")
        );
      } else {
        const outputDir = resolve(process.cwd(), options.output || ".");
        const writtenPaths = await writeExtractedFiles(extracted, outputDir);
        fileSpinner.succeed(
          chalk.magenta.bold(`Wrote ${writtenPaths.length} file${writtenPaths.length !== 1 ? "s" : ""} to disk`)
        );
        printFilesSummary(writtenPaths, outputDir);
      }
    } catch (error) {
      fileSpinner.fail(chalk.red.bold("Failed to write files"));
      console.error(chalk.red(`  ⚠  ${error.message}`));
    }
  }

  // ── Save full report (if --save flag) ──────────────────────────────
  if (options.save) {
    try {
      const filePath = await saveOutput(task, devOutput, reviewOutput);
      console.log(
        chalk.green.bold("\n  💾  Report saved to: ") + chalk.white(filePath)
      );
    } catch (error) {
      console.error(
        chalk.red(`\n  ⚠  Failed to save report: ${error.message}`)
      );
    }
  }

  console.log();
}
