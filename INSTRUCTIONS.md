# 📘 Maestro CLI — Setup & Usage Instructions

> Step-by-step guide to get Maestro CLI running on any device with any LLM provider.

---

## 📋 Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation (First Time)](#2-installation-first-time)
3. [Configuration — Pick Your Provider](#3-configuration--pick-your-provider)
4. [Running Maestro](#4-running-maestro)
5. [Setting Up on Another Device](#5-setting-up-on-another-device)
6. [Command Reference](#6-command-reference)
7. [Understanding the Output](#7-understanding-the-output)
8. [Saving Output to Files](#8-saving-output-to-files)
9. [Switching Between Providers](#9-switching-between-providers)
10. [Uninstalling](#10-uninstalling)
11. [Common Issues & Fixes](#11-common-issues--fixes)

---

## 1. Prerequisites

Before you start, make sure you have:

### ✅ Node.js (version 18 or higher)

Check if you have it:

```bash
node --version
```

If not installed, download from: [https://nodejs.org](https://nodejs.org)
Choose the **LTS** version.

### ✅ npm (comes with Node.js)

```bash
npm --version
```

### ✅ An API Key from ANY Supported Provider

You only need **one** — pick whichever you prefer:

| Provider | Where to Get a Key | Free Tier? |
|---|---|---|
| **OpenAI** (GPT) | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | Limited credits |
| **Groq** | [console.groq.com/keys](https://console.groq.com/keys) | ✅ Generous free tier |
| **Anthropic** (Claude) | [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys) | Limited credits |
| **Google Gemini** | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) | ✅ Free tier available |

> 💡 **Tip:** If you're just getting started and want a free option, **Groq** or **Google Gemini** are great choices.

---

## 2. Installation (First Time)

Open your terminal (Command Prompt, PowerShell, or Terminal) and run:

```bash
# Navigate to where you want to keep the project
cd C:\Users\YourName\Projects

# Clone or copy the project folder
# If you have it as a zip, extract it here

# Go into the project directory
cd maestro-cli

# Install all dependencies
npm install

# Link it as a global CLI command
npm link
```

After `npm link`, you can type `maestro` from **any directory** in your terminal.

### Verify it works:

```bash
maestro --help
```

You should see the Maestro banner and available commands.

---

## 3. Configuration — Pick Your Provider

### Step 1: Create your environment file

```bash
# Windows (Command Prompt)
copy .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

### Step 2: Add your API key

Open the `.env` file in any text editor and **uncomment + fill in** the key for your provider:

#### If using OpenAI:
```env
OPENAI_API_KEY=sk-your-actual-key-here
```

#### If using Groq:
```env
GROQ_API_KEY=gsk_your-actual-key-here
```

#### If using Anthropic (Claude):
```env
ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
```

#### If using Google Gemini:
```env
GEMINI_API_KEY=AIza-your-actual-key-here
```

**That's it!** Maestro will auto-detect which provider to use based on which key you've set.

**⚠️ Security Note:** Never share your `.env` file or commit it to Git. The `.gitignore` file already excludes it.

---

## 4. Running Maestro

### Basic usage:

```bash
maestro run "your coding task here"
```

### Real examples:

```bash
# Generate an Express middleware
maestro run "build an express auth middleware with JWT"

# Create a React component
maestro run "create a responsive navbar component in React"

# Write a utility function
maestro run "write a TypeScript function to validate email addresses"

# Build an API
maestro run "create a REST API for user management with Node.js and MongoDB"
```

### What happens when you run a command:

1. 🎼 The Maestro banner appears
2. 🔌 The detected provider & model are shown
3. 📋 Your task is displayed
4. ⏳ The **Dev Agent** spinner starts — it's generating code
5. 🟢 Dev Agent output appears (in green)
6. ⏳ The **Review Agent** spinner starts — it's reviewing the code
7. 🟡 Review Agent feedback appears (in yellow)
8. ⏱️ Completion time is shown

---

## 5. Setting Up on Another Device

To set up Maestro CLI on a new computer:

### Step 1: Transfer the project

**Option A — Git (recommended):**

```bash
git clone https://github.com/your-username/maestro-cli.git
```

**Option B — Manual copy:**

Copy the entire `maestro-cli` folder to the new device (via USB, cloud drive, etc.).
**Do NOT copy** `node_modules/` or `.env` — they'll be recreated.

### Step 2: Install dependencies

```bash
cd maestro-cli
npm install
```

### Step 3: Configure your API key

```bash
# Create the .env file
cp .env.example .env

# Edit it and add your preferred provider's key
```

### Step 4: Link globally

```bash
npm link
```

### Step 5: Verify

```bash
maestro --help
maestro run "write a hello world function in Python"
```

---

## 6. Command Reference

### `maestro run "<task>"`

Run a coding task through the Dev → Review pipeline.

```bash
maestro run "build a login form with validation"
```

### `maestro run "<task>" --provider <name>`

Use a specific LLM provider:

```bash
maestro run "build a login form" --provider groq
maestro run "build a login form" --provider anthropic
maestro run "build a login form" --provider gemini
maestro run "build a login form" --provider openai
```

### `maestro run "<task>" --model <model>`

Override the model:

```bash
maestro run "build a login form" --provider openai --model gpt-4o
maestro run "build a login form" --provider groq --model llama-3.1-8b-instant
maestro run "build a login form" --provider anthropic --model claude-sonnet-4-20250514
maestro run "build a login form" --provider gemini --model gemini-1.5-pro
```

### `maestro run "<task>" --save`

Save output to a file:

```bash
maestro run "build a login form" --save
# Saves to: ./output/build-a-login-form_2026-04-03T15-44-00.md
```

### `maestro --help`

Show all available commands and options.

### `maestro --version`

Show the current version.

---

## 7. Understanding the Output

When you run a task, the output has two main sections:

### 🛠️ Dev Agent Output (Green)

This is the **generated code**. It includes:

- Complete, working code files
- Comments explaining the code
- Import statements and configurations
- Architectural decisions

### 🔍 Review Agent Feedback (Yellow)

This is the **code review**. It includes:

- **Summary** — Overall assessment
- **Strengths** — What's done well
- **Issues Found** — Bugs, security issues, improvements (rated by severity)
- **Performance Suggestions** — How to make it faster
- **Improved Code** — Corrected snippets (if applicable)

---

## 8. Saving Output to Files

Use the `--save` flag (or `-s` for short):

```bash
maestro run "create a caching middleware" --save
```

This creates a markdown file in the `./output/` directory with:

- The original task
- Timestamp
- Dev Agent output
- Review Agent feedback

The filename is auto-generated from your task description and timestamp.

---

## 9. Switching Between Providers

### Method 1: Use the `--provider` flag (per-command)

```bash
maestro run "task" --provider groq        # Use Groq for this one
maestro run "task" --provider anthropic   # Use Claude for this one
maestro run "task" --provider gemini      # Use Gemini for this one
```

### Method 2: Set a default in `.env`

If you have multiple API keys set, you can force a default provider:

```env
OPENAI_API_KEY=sk-...
GROQ_API_KEY=gsk_...
MAESTRO_PROVIDER=groq      # ← Always use Groq unless --provider is passed
```

### Method 3: Auto-detection

If you only have **one** API key set, Maestro uses that provider automatically. No `--provider` needed.

### Default models per provider:

| Provider    | Default Model                |
| ----------- | ---------------------------- |
| OpenAI      | `gpt-4o-mini`                |
| Groq        | `llama-3.3-70b-versatile`    |
| Anthropic   | `claude-sonnet-4-20250514`   |
| Gemini      | `gemini-2.0-flash`           |

---

## 10. Uninstalling

### Remove the global link:

```bash
npm unlink -g maestro-cli
```

### Delete the project folder:

Simply delete the `maestro-cli` directory.

---

## 11. Common Issues & Fixes

### ❌ "No API key found"

**Cause:** No `.env` file or no API key is set.

**Fix:**

```bash
cp .env.example .env
# Then edit .env and add at least one API key
```

### ❌ "Unknown provider"

**Cause:** You passed an invalid `--provider` value.

**Fix:** Use one of: `openai`, `groq`, `anthropic`, `gemini`

### ❌ "401 Unauthorized"

**Cause:** Invalid or expired API key.

**Fix:** Generate a new key from your provider's dashboard.

### ❌ "Command not found: maestro"

**Cause:** The CLI isn't linked globally.

**Fix:**

```bash
cd path/to/maestro-cli
npm link
```

### ❌ "ERR_MODULE_NOT_FOUND"

**Cause:** Dependencies aren't installed.

**Fix:**

```bash
npm install
```

### ❌ "429 Too Many Requests"

**Cause:** You've hit the provider's rate limit.

**Fix:** Wait a minute and try again, or switch to a different provider with `--provider`.

### ❌ Output is cut off

**Cause:** The response hit the token limit.

**Fix:** Try a more specific task, or use a more capable model with `--model`.

---

## 💡 Tips

1. **Be specific** in your tasks — the more detail you give, the better the output.
2. **Use `--save`** when you want to reference the output later.
3. **Try different providers** — each has different strengths; Groq is fast, Claude is great at reasoning.
4. **Wrap your task in quotes** so the CLI treats it as a single argument.
5. **Check the review feedback** — it often catches things the Dev Agent misses.
6. **Groq is the fastest** — if speed matters, use `--provider groq`.
7. **Multiple keys?** Set `MAESTRO_PROVIDER` in `.env` to pick a default.

---

<p align="center">
  <em>Happy coding with Maestro! 🎼</em>
</p>
