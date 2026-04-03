/**
 * File Parser — Extracts code files from LLM output
 *
 * Parses the Dev Agent's markdown response to identify code blocks
 * with filenames, then writes them as actual files on disk.
 *
 * Supported patterns:
 *   ### **filename.py**       → ``` code ```
 *   ### `filename.py`         → ``` code ```
 *   #### filename.py          → ``` code ```
 *   **filename.py**           → ``` code ```
 *   `filename.py`             → ``` code ```
 *   File: filename.py         → ``` code ```
 *   // filename.py  (inside code block first line)
 *   # filename.py   (inside code block first line)
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import chalk from "chalk";

/**
 * Extract file blocks from the LLM's markdown output.
 *
 * @param {string} markdown — Raw markdown output from the Dev Agent.
 * @returns {Array<{ filename: string, language: string, content: string }>}
 */
export function extractFiles(markdown) {
  const files = [];
  const seen = new Set();

  // Regex to find code blocks: ```lang\n...code...\n```
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;

  // Patterns to find filenames in the text BEFORE a code block
  // We'll look at the ~3 lines before each code block
  const filenamePatterns = [
    // ### **src/main.py**  or  ### `main.py`  or  ### main.py
    /#{1,4}\s+\**`?([a-zA-Z0-9_\-/.]+\.[a-zA-Z0-9]+)`?\**/,
    // **filename.ext**
    /\*\*([a-zA-Z0-9_\-/.]+\.[a-zA-Z0-9]+)\*\*/,
    // `filename.ext`
    /`([a-zA-Z0-9_\-/.]+\.[a-zA-Z0-9]+)`/,
    // File: filename.ext  or  Filename: src/index.js
    /[Ff]ile(?:name)?:\s*`?([a-zA-Z0-9_\-/.]+\.[a-zA-Z0-9]+)`?/,
  ];

  // Patterns for filename as the first line INSIDE a code block
  const inlineFilenamePatterns = [
    // // filename.ext  or  # filename.ext  or  -- filename.ext  or  /* filename.ext */
    /^(?:\/\/|#|--|\/\*)\s*([a-zA-Z0-9_\-/.]+\.[a-zA-Z0-9]+)\s*\*?\/?$/,
  ];

  let match;
  while ((match = codeBlockRegex.exec(markdown)) !== null) {
    const language = match[1] || "";
    let content = match[2];
    const blockStart = match.index;

    // Look at the text before this code block (last 300 chars)
    const textBefore = markdown.slice(Math.max(0, blockStart - 300), blockStart);
    const linesBefore = textBefore.split("\n").slice(-5); // Last 5 lines

    let filename = null;

    // Strategy 1: Check lines before the code block for a filename
    for (let i = linesBefore.length - 1; i >= 0; i--) {
      const line = linesBefore[i].trim();
      if (!line) continue; // skip empty lines

      for (const pattern of filenamePatterns) {
        const m = line.match(pattern);
        if (m) {
          filename = m[1];
          break;
        }
      }
      if (filename) break;
    }

    // Strategy 2: Check the first line inside the code block
    if (!filename) {
      const firstLine = content.split("\n")[0]?.trim();
      for (const pattern of inlineFilenamePatterns) {
        const m = firstLine?.match(pattern);
        if (m) {
          filename = m[1];
          // Remove the filename comment line from the content
          content = content.split("\n").slice(1).join("\n");
          break;
        }
      }
    }

    // Strategy 3: Infer filename from language if we only have one block of that language
    if (!filename && language) {
      const ext = languageToExtension(language);
      if (ext) {
        filename = `main${ext}`;
      }
    }

    // Skip if we still don't have a filename or it's a duplicate
    if (!filename) continue;

    // Clean up the filename
    filename = filename.replace(/^[./\\]+/, ""); // Remove leading ./ or /

    if (seen.has(filename)) continue;
    seen.add(filename);

    files.push({
      filename,
      language,
      content: content.trimEnd() + "\n",
    });
  }

  return files;
}

/**
 * Write extracted files to disk under an output directory.
 *
 * @param {Array<{ filename: string, content: string }>} files
 * @param {string} outputDir — Base directory to write files into.
 * @returns {Promise<string[]>} List of written file paths.
 */
export async function writeExtractedFiles(files, outputDir) {
  const writtenPaths = [];

  for (const file of files) {
    const fullPath = join(outputDir, file.filename);
    const dir = dirname(fullPath);

    // Create subdirectories as needed
    await mkdir(dir, { recursive: true });
    await writeFile(fullPath, file.content, "utf-8");

    writtenPaths.push(fullPath);
  }

  return writtenPaths;
}

/**
 * Print a summary of the files that were written.
 *
 * @param {string[]} paths — Written file paths.
 * @param {string} outputDir — Base output directory.
 */
export function printFilesSummary(paths, outputDir) {
  console.log(chalk.cyan.bold("\n  📁  Files Created:"));
  console.log(chalk.gray("  " + "─".repeat(50)));
  console.log(chalk.gray(`  Output directory: ${outputDir}\n`));

  for (const p of paths) {
    console.log(chalk.green(`    ✔  ${p}`));
  }

  console.log(chalk.gray("\n  " + "─".repeat(50)));
  console.log(
    chalk.white(`  Total: ${paths.length} file${paths.length !== 1 ? "s" : ""} created\n`)
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────

/**
 * Map a markdown language tag to a file extension.
 */
function languageToExtension(lang) {
  const map = {
    javascript: ".js",
    js: ".js",
    typescript: ".ts",
    ts: ".ts",
    python: ".py",
    py: ".py",
    java: ".java",
    cpp: ".cpp",
    c: ".c",
    go: ".go",
    rust: ".rs",
    ruby: ".rb",
    php: ".php",
    html: ".html",
    css: ".css",
    json: ".json",
    yaml: ".yaml",
    yml: ".yml",
    sql: ".sql",
    bash: ".sh",
    sh: ".sh",
    shell: ".sh",
    dockerfile: "Dockerfile",
    xml: ".xml",
    toml: ".toml",
    swift: ".swift",
    kotlin: ".kt",
    dart: ".dart",
    lua: ".lua",
    r: ".r",
    jsx: ".jsx",
    tsx: ".tsx",
    vue: ".vue",
    svelte: ".svelte",
    scss: ".scss",
    less: ".less",
    graphql: ".graphql",
    proto: ".proto",
    markdown: ".md",
    md: ".md",
  };
  return map[lang.toLowerCase()] || null;
}
