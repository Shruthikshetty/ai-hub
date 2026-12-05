# AI Hub

AI Hub is your personal AI aggregator built on the **Bring Your Own Key (BYOK)** philosophy. You can run AI models of your choice from any available cloud provider (like OpenAI, Anthropic, etc.), or run local models completely offline using tools like [Ollama](https://ollama.com/).

## 🚀 Key Features

- **Local App, Your Keys**: AI Hub runs entirely on your machine — no servers, no telemetry. However, when using cloud providers, your prompts and responses are processed by those providers and may be subject to their data retention policies. For full privacy, use local providers like Ollama or LM Studio.
- **Multi-Provider Support**: Seamlessly switch between 20+ AI providers — cloud or local.
- **Advanced AI Chat**: Modular chat interface with multi-model support, conversation history, and context persistence.
- **Built-in AI Tools & Extensibility**: Extend model capabilities with tools available within the chat:
  - 🔍 **Web Search** — Ground model responses with real-time search results (supported on OpenAI [OpenAI only], xAI, Groq [only `openai/gpt-oss-20b`, `openai/gpt-oss-120b`], Google, Vercel AI Gateway).
  - 🔌 **Model Context Protocol (MCP)** — Connect custom local (`stdio`) and remote (`http`) MCP servers to dynamically equip models with external tools and workflows.
  - 👤 **User Profile Access** — Models can access your personal profile for more personalized responses.
  - 🖼️ **Image Generation** — Generate images directly from the chat interface using supported models.
- **Image Generation & Gallery**: Dedicated view for generating images with a full gallery, detailed metadata, and download/delete support.
- **Video Generation & Gallery**: Dedicated view for generating videos with a full gallery, hover-to-play grid, and detailed metadata support.
- **Voice Generation (TTS)**: Dedicated text-to-speech synthesis view powered by ElevenLabs.
- **Telegram Bot Connector**: Interact with your models externally with Telegram integration, command handling, and configurable message limits.
- **Reasoning Support**: Native support for reasoning/thinking models (e.g., GPT-5, Grok).
- **Model Catalog & Custom Models**: Built-in model catalog with automatic & manual sync, favorites/hiding, and custom model support for local providers (Ollama, LM Studio) or missing models.
- **Secure Key Management**: API keys are encrypted at rest using AES encryption.
- **Modern UI/UX**: Stunning interface with Light, Dark, and System theme support.

## 📥 Download

Get the latest version of AI Hub for your operating system:

| Platform    | Download                                                                              |
| :---------- | :------------------------------------------------------------------------------------ |
| **Windows** | [Download .exe](https://github.com/shruthikshetty/ai-hub/releases/latest)             |
| **macOS**   | [Download .dmg](https://github.com/shruthikshetty/ai-hub/releases/latest)             |
| **Linux**   | [Download .AppImage / .deb](https://github.com/shruthikshetty/ai-hub/releases/latest) |

> [!TIP]
> After downloading, just run the installer and you're ready to go! No complex setup required. See the [Getting Started Guide](./docs/getting-started.md) for configuring providers, syncing the model catalog, and adding local models (Ollama, LM Studio).

## 🔌 Supported Providers

AI Hub supports a wide range of cloud and local providers:

- **Cloud Providers**: OpenAI, Google AI Studio, OpenRouter, Groq, xAI, Together AI, Fireworks AI, Vercel AI Gateway, Hugging Face, Mistral, Cerebras, Cohere, Alibaba Cloud, Nvidia NIM, ElevenLabs, Ninja Chat, OpenCode, Poe.
- **Local & Custom Providers**: Ollama, LM Studio, Custom OpenAI-compatible endpoints.

## 📚 Documentation & Additional Reads

- [Getting Started Guide](./docs/getting-started.md) — Quick start, provider setup, syncing the model catalog, and adding local/custom models (Ollama, LM Studio).
- [Provider Matrix](./docs/provider-matrix.md) — Feature and capability support across providers (Chat, Image, Video, TTS, Web Search, etc.).
- [Security & Privacy Guide](./docs/security.md) — How API keys, chats, and local data are encrypted and handled.

## 🛠️ Tech Stack

- **Runtime**: [Electron](https://www.electronjs.org/), [Node.js](https://nodejs.org/)
- **Frontend**: [React](https://react.dev/) (v19), [Vite](https://vitejs.dev/), [Tailwind CSS](https://tailwindcss.com/) (v4), [Zustand](https://zustand-demo.pmnd.rs/)
- **UI & Styling**: [Radix UI](https://www.radix-ui.com/), [shadcn/ui](https://ui.shadcn.com/), [Lucide React](https://lucide.dev/), [Streamdown](https://github.com/vercel/streamdown)
- **Backend/Logic**: [Hono](https://hono.dev/)
- **Data Fetching**: [TanStack React Query](https://tanstack.com/query/latest)
- **Database**: [Drizzle ORM](https://orm.drizzle.team/), [LibSQL](https://github.com/tursodatabase/libsql) (SQLite)
- **Validation**: [Zod](https://zod.dev/)
- **AI Integration**: [Vercel AI SDK](https://sdk.vercel.ai/) (v7), [@ai-sdk/mcp](https://www.npmjs.com/package/@ai-sdk/mcp) (Model Context Protocol)
- **Bot Connectors**: [GrammY](https://grammy.dev/) (Telegram bot integration)
- **Testing**: [Vitest](https://vitest.dev/)

## 📦 Project Structure

```text
├── electron.vite.config.ts  # Vite configuration for Electron
├── drizzle.config.ts        # Drizzle ORM configuration
├── electron-builder.yml     # Electron Builder configuration
├── src/
│   ├── common/              # Shared logic, shared Zod schemas, types, and constants
│   ├── main/                # Main process code (Electron & Hono backend)
│   │   ├── config/          # Application configurations
│   │   ├── db/              # Database connections, schemas, and migrations
│   │   ├── middlewares/     # Hono middlewares
│   │   ├── routes/          # API routes for providers, models, settings, etc.
│   │   ├── worker.ts        # Worker process entry point
│   │   └── index.ts         # Main process entry point
│   ├── preload/             # Electron preload scripts
│   └── renderer/            # Renderer process code (React App frontend)
│       └── src/             # Frontend source
│           ├── components/  # Reusable UI components
│           ├── hooks/       # Custom React hooks
│           ├── pages/       # React application pages/routes
│           ├── store/       # Zustand state management
│           └── main.tsx     # React application entry point
└── out/                     # Build output directory (generated)
```

## ⚡ Getting Started

### Prerequisites

- Node.js (v22.22 or higher recommended)
- npm (or bun/yarn/pnpm)

### Installation

Clone the repository and install dependencies:

```bash
git clone <your-repo-url>
cd ai-hub
npm install
```

### Development

Start the app in development mode with hot-reload:

```bash
npm run dev
```

### 📖 API Documentation

AI Hub uses **Zod OpenAPI** to generate a standard OpenAPI 3.0 specification. During local development, you can access the interactive API reference:

- **Interactive UI**: [http://localhost:3000/reference](http://localhost:3000/reference) (Powered by [Scalar](https://scalar.com/))
- **OpenAPI Spec**: [http://localhost:3000/doc](http://localhost:3000/doc)

> [!NOTE]
> This is only available when running the app in development mode (`npm run dev` or `bun run dev`).

### Database Management

Commands for managing your local SQLite database with Drizzle:

- **Generate Migrations**:
  ```bash
  npm run drizzle:generate
  ```
- **Open Drizzle Studio** (Visual database editor):
  ```bash
  npm run drizzle:studio
  ```
- **Push Changes** (Prototyping):
  Push schema changes directly to the database without generating migrations.
  ```bash
  npm run drizzle:push
  ```

### Testing

Run the test suite using Vitest:

```bash
npm run test
```

### Linting & Formatting

- **Lint Code**:
  ```bash
  npm run lint
  ```
- **Format Code**:
  ```bash
  npm run format
  ```

## 🏗️ Building for Production

Compile and package the application for your operating system:

### Windows

```bash
npm run build:win
```

### macOS

```bash
npm run build:mac
```

### Linux

```bash
npm run build:linux
```

The packaged application will be available in the `dist/` directory.

## 📝 Configuration

- **Environment Variables**: Manage `.env` files for sensitive configs.
- **Electron Builder**: Modify `electron-builder.yml` to change app metadata, icons, and build settings.

## ✨ App Showcase

### Dashboard

The central hub for all AI-powered modules.
![Dashboard](./screenshots/app-dashboard.png)

### Chat & Tools

Intuitive conversational experience with multi-model support, reasoning, and integrated tool capabilities.
![Chat Main](./screenshots/chat-main.png)

Equip models with built-in Web Search, Image Generation, Profile Access, and custom MCP servers.
![Tools and MCP](./screenshots/tools-and-mcp.png)

### Image Generation & Details

Create stunning visuals with built-in image generation capabilities using available image models.
![Image Generation](./screenshots/image-gen.png)

View detailed metadata and actions for each generated image.
![Image Details](./screenshots/image-details.png)

### Video Generation

Generate dynamic videos directly from prompts using supported models. Browse your creations in a gallery featuring an organic hover-to-play tile interface.
![Video Generation](./screenshots/video-gen.png)

### Voice Generation (TTS)

Synthesize natural-sounding speech with configurable voices, formats, and speeds.
![Voice Generation TTS](./screenshots/tts-options.png)

### AI Providers

Securely manage and switch between various AI service providers.
![AI Providers](./screenshots/ai-providers.png)

### Model Catalog

Browse, search, favorite, hide, sync, and add custom or local models (Ollama, LM Studio).
![Model Catalog](./screenshots/model-catalog.png)

### Connectors

Configure external integrations such as the Telegram bot connector.
![Connectors](./screenshots/connectors-tab.png)

### Personal Profile

Manage your identity and app-wide preferences.
![User Profile](./screenshots/user-profile.png)

### Themes

Switch between light and dark themes.
![Themes](./screenshots/themes.png)
