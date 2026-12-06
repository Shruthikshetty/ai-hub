# Getting Started with AI Hub

Welcome to **AI Hub**, your personal AI aggregator. AI Hub brings together the world's most powerful AI models—from OpenAI and Google to specialized providers like ElevenLabs—all into one unified, locally-stored interface.

> [!IMPORTANT]
> **Privacy First:** Your chats and keys are stored locally. Read our [Security & Privacy Guide](./security.md) to understand how your data is handled.

## 🚀 Quick Start Guide

Getting up and running takes just a few minutes:

### 1. Obtain an API Key

To use the models, you'll need an API key from a provider.

- **Pro Tip:** For a quick, free tryout, we recommend **Google AI Studio**. You can get a free API key there and start chatting immediately.
- **OpenAI Standard:** Most providers in AI Hub follow the OpenAI specification, ensuring a stable and reliable experience.

### 2. Configure your Provider

1.  Open the app and head to the **Settings** tab.
2.  Select the **Providers** section.
3.  Find your provider (e.g., Google or OpenAI), enter your API key, and toggle it to **Enabled**.
4.  Save your settings.

### 3. Start Chatting & Generating

Once configured, you can head to the main interface to:

- **Chat:** Interact with LLMs for text generation and reasoning.
- **Generate Images/Video:** Use specialized models to create media.
- **TTS (Text-to-Speech):** Convert your text into high-quality audio.

> [!TIP]
> Always check the [Provider Matrix](./provider-matrix.md) to see exactly which features (Chat, Image, Video, etc.) are supported by each provider.

---

## 📦 Managing Models (Catalog, Resync & Local Providers)

AI Hub uses a local **Model Catalog** to track available models and their capabilities across all providers.

### Syncing the Model Catalog

- **Automatic Sync:** AI Hub automatically syncs the remote model catalog on first launch and refreshes it on startup when the previous sync is at least 7 days old.
- **Manual Resync:** If a new cloud model was recently released and isn't showing up yet, go to **Settings → Catalog** and click **Sync Catalog**. Favorites and hidden flags for catalog models that remain in the remote catalog, along with custom models, are preserved during sync.

### Adding Missing or Local Models (Ollama, LM Studio, Custom Providers)

Local providers like **Ollama** and **LM Studio** (as well as private, fine-tuned, or brand-new models not yet in the remote catalog) need to be added manually so AI Hub knows their model ID and capabilities:

1. Ensure the provider is configured and enabled under **Settings → Providers** (for example, Ollama or LM Studio).
2. Open **Settings → Catalog** and click **Add Custom Model**.
3. Choose the **Provider** (e.g., `ollama`, `lm-studio`, or a custom OpenAI-compatible provider).
4. Enter the exact **Model ID** expected by that provider (e.g., `llama3.2` or `qwen2.5-coder` for Ollama, or the loaded model identifier in LM Studio) and a display **Name**.
5. Select at least one **Input** and **Output** modality (for a basic chat model, choose **Text** for both), configure optional **Capabilities** (such as Vision, Function Calling, or Reasoning) if needed, then save.

> [!NOTE]
> Custom models added in-app are kept separate from the remote catalog and will **not** be overwritten when you run **Sync Catalog**.

### Organizing Your Model Picker

- In **Settings → Catalog**, you can **favorite** models for quick access or **hide** models you don't use so your chat model menu stays clean.

---

## 🛠️ Advanced Features & Options

### The Side Tray

For more control over your experience, look for the **Side Tray**. This is where you'll find advanced options such as:

- **System Prompts:** Set the "personality" or instructions for the AI.
- **Tool Selection:** Enable features like **Web Search**.
  - _Note:_ Some providers only support search using their own built-in tools.

---

## 🔍 Troubleshooting & Model Behavior

Because AI Hub is an aggregator that "dumps" many models together into one interface, you may occasionally encounter issues:

- **Non-Responsive Models:** Not all models support all input types or protocols. If a model fails to respond, it is often due to provider-side limitations.
- **What to do?** If a model isn't working as expected, try:
  1.  Switching to a different **Model** within the same provider.
  2.  Checking your **Advanced Options** in the Side Tray.
  3.  Verifying the provider's status in the [Provider Matrix](./provider-matrix.md).

Happy Chatting!
