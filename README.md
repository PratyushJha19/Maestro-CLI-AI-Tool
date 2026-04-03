# 🎼 Maestro CLI

> A multi-agent AI command-line tool that orchestrates **Dev** and **Review** agents to collaborate on coding tasks — powered by **any LLM provider**.

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)
![Version](https://img.shields.io/badge/Version-1.0.0-cyan)

---

## ✨ What It Does

Maestro CLI takes a natural-language coding task and runs it through a **two-agent pipeline**:

1. **🛠️ Dev Agent** — A senior software engineer that generates clean, production-ready code.
2. **🔍 Review Agent** — A strict code reviewer that identifies issues, suggests improvements, and optimizes the output.

The result is code that's been **generated _and_ reviewed** in a single command.

---

## 🔌 Supported Providers

| Provider | Env Variable | Default Model | Docs |
|---|---|---|---|
| **OpenAI** (GPT) | `OPENAI_API_KEY` | `gpt-4o-mini` | [platform.openai.com](https://platform.openai.com/api-keys) |
| **Groq** | `GROQ_API_KEY` | `llama-3.3-70b-versatile` | [console.groq.com](https://console.groq.com/keys) |
| **Anthropic** (Claude) | `ANTHROPIC_API_KEY` | `claude-sonnet-4-20250514` | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| **Google Gemini** | `GEMINI_API_KEY` | `gemini-2.0-flash` | [aistudio.google.com](https://aistudio.google.com/app/apikey) |

> **Auto-detection:** Just set your API key — Maestro automatically detects which provider to use. No extra config needed!

---

## 📦 Installation

### Prerequisites

- **Node.js** v18 or higher
- An API key from **any** supported provider above

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/your-username/maestro-cli.git
cd maestro-cli

# 2. Install dependencies
npm install

# 3. Configure your API key (pick ANY provider)
cp .env.example .env
# Edit .env and uncomment + fill in your preferred provider's key

# 4. Link the CLI globally
npm link
```

That's it! You can now use `maestro` from anywhere in your terminal.

---

## 🚀 Usage

### Basic Command

```bash
maestro run "<your coding task>"
```

### Examples

```bash
# Generate an Express auth middleware (uses auto-detected provider)
maestro run "build an express auth middleware with JWT"

# Explicitly use Groq
maestro run "create a responsive React navbar" --provider groq

# Use Anthropic Claude with a specific model
maestro run "write a rate limiter" --provider anthropic --model claude-sonnet-4-20250514

# Use Google Gemini
maestro run "create a REST API for a todo app" --provider gemini

# Save output to a file
maestro run "build a caching middleware" --save
```

### Flags

| Flag                      | Description                                              |
| ------------------------- | -------------------------------------------------------- |
| `-p`, `--provider <name>` | LLM provider: `openai`, `groq`, `anthropic`, `gemini`   |
| `-m`, `--model <name>`    | Override the model (uses provider default if omitted)    |
| `-s`, `--save`            | Save the output to a markdown file in `./output/`        |
| `-V`, `--version`         | Display the version number                               |
| `-h`, `--help`            | Show help information                                    |

---

## 🏗️ Architecture

```
maestro-cli/
├── bin/
│   └── cli.js              # CLI entry point (Commander.js)
├── src/
│   ├── agents/
│   │   ├── devAgent.js      # Dev Agent — code generation
│   │   └── reviewAgent.js   # Review Agent — code review
│   ├── core/
│   │   └── orchestrator.js  # Pipeline controller
│   └── utils/
│       ├── llm.js           # Multi-provider LLM client
│       └── fileWriter.js    # Output file writer
├── .env.example             # Environment variable template
├── .gitignore
├── package.json
├── INSTRUCTIONS.md          # Detailed setup guide
└── README.md
```

### Provider Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│   callLLM() │────▶│ resolveProvider()│────▶│   Adapter    │
│             │     │ (auto-detect or  │     │ (per-provider│
│             │     │  explicit flag)  │     │  req/res fmt)│
└─────────────┘     └──────────────────┘     └──────┬───────┘
                                                     │
                    ┌────────────────────────────────┬┴──────────────────┐
                    ▼                ▼               ▼                   ▼
              ┌──────────┐   ┌──────────┐   ┌──────────────┐   ┌──────────┐
              │  OpenAI  │   │   Groq   │   │  Anthropic   │   │  Gemini  │
              └──────────┘   └──────────┘   └──────────────┘   └──────────┘
```

### Pipeline Flow

```
User Task
    │
    ▼
┌──────────┐     ┌──────────────┐     ┌──────────────┐
│   CLI    │────▶│  Dev Agent   │────▶│ Review Agent │
│ (input)  │     │ (generates)  │     │  (reviews)   │
└──────────┘     └──────────────┘     └──────────────┘
                                              │
                                              ▼
                                     ┌──────────────┐
                                     │   Formatted  │
                                     │    Output    │
                                     └──────────────┘
```

---

## ⚙️ Configuration

### Environment Variables

| Variable           | Required     | Default                     | Description                         |
| ------------------ | ------------ | --------------------------- | ----------------------------------- |
| `OPENAI_API_KEY`   | One of these | —                           | OpenAI API key                      |
| `GROQ_API_KEY`     | is required  | —                           | Groq API key                        |
| `ANTHROPIC_API_KEY` | ↑           | —                           | Anthropic API key                   |
| `GEMINI_API_KEY`   | ↑            | —                           | Google Gemini API key               |
| `MAESTRO_PROVIDER` | No           | (auto-detect)               | Force a specific provider           |
| `MAESTRO_MODEL`    | No           | (provider default)          | Override the default model          |

### Provider Auto-Detection

If you don't specify `--provider`, Maestro checks your env keys in this order:
1. `OPENAI_API_KEY` → uses OpenAI
2. `GROQ_API_KEY` → uses Groq
3. `ANTHROPIC_API_KEY` → uses Anthropic
4. `GEMINI_API_KEY` → uses Gemini

To override when multiple keys are set, use `--provider` or set `MAESTRO_PROVIDER` in `.env`.

---

## 🎨 Output Formatting

Maestro uses color-coded, clearly separated output:

- 🔵 **Cyan** — Headings and section titles
- 🟢 **Green** — Dev Agent generated code
- 🟡 **Yellow** — Review Agent feedback
- ⚪ **Gray** — Dividers and metadata

A loading spinner displays while each agent processes, so you always know what's happening.

---

## 🧩 Extending Maestro

### Adding a New Agent

1. Create a new file in `src/agents/` (e.g., `testAgent.js`)
2. Import and use `callLLM` from `src/utils/llm.js`
3. Add the agent to the pipeline in `src/core/orchestrator.js`

### Adding a New Provider

1. Add an entry to the `PROVIDERS` object in `src/utils/llm.js`
2. Create a `buildRequest` function for the API format
3. Create an `extractContent` function for the response format
4. Add the env key to `.env.example`

---

## 🐛 Troubleshooting

| Problem                        | Solution                                                                 |
| ------------------------------ | ------------------------------------------------------------------------ |
| `No API key found`             | Set at least one provider key in `.env` (see `.env.example`)            |
| `Unknown provider "xxx"`       | Use one of: `openai`, `groq`, `anthropic`, `gemini`                    |
| `401 Unauthorized`             | Check that your API key is valid and has credits                         |
| `429 Too Many Requests`        | You've hit the rate limit — wait a moment and retry                     |
| `Command not found: maestro`   | Run `npm link` again from the project directory                         |
| `ERR_MODULE_NOT_FOUND`         | Run `npm install` to ensure all dependencies are installed              |

---

## 📄 License

MIT © Maestro CLI

---

<p align="center">
  <strong>Built with ❤️ and multiple AI agents</strong>
</p>
