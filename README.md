# VocalFlow Windows Clone

A Windows desktop voice dictation app built with **Electron**, **Deepgram**, and **Grok (xAI)**.

This app allows the user to:

- Press a global shortcut
- Speak into the microphone
- Convert speech to text using **Deepgram**
- Improve grammar using **Grok**
- Automatically copy the final polished text to the clipboard

---

## Features

- 🎙️ Hold-free voice dictation using a global keyboard shortcut
- 🧠 Grammar correction with Grok (xAI)
- 📋 Automatic clipboard copy
- 🖥️ Desktop UI built with Electron
- 🔐 Environment variable support for API key safety

---

## Tech Stack

- **Electron**
- **JavaScript**
- **Deepgram Speech-to-Text API**
- **xAI Grok Chat Completions API**
- **HTML / CSS**

---

## Folder Structure

```bash
vocalflow-windows-personalized
│  .env.example
│  .gitignore
│  config.js
│  index.html
│  package.json
│
└─ src
   │  main.js
   │  preload.js
   │  renderer.js