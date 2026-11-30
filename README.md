# ECHO — Voice Accessibility for the Web

> Browse any website by voice — in your language, on your terms.

![ECHO landing page](<img width="2850" height="1510" alt="Screenshot 2026-11-30 231159" src="https://github.com/user-attachments/assets/6cd38382-53b7-4cc8-bde1-fa7e803cc9ee" />
)

ECHO is a browser extension and local AI stack that lets people navigate real websites using natural speech in English or any of India's 22 scheduled languages. It reads page headings, locates labelled controls by name, and fills form fields — showing a clear action plan before touching anything, so the user stays in control at every step.

Built for the **Scalar × Wispr Flow Hackathon 2024** as a working prototype targeting voice accessibility on IRCTC and the broader open web.

---

## Quick Start

> Requires [Git](https://git-scm.com) and [Docker Desktop](https://www.docker.com/products/docker-desktop/). No API keys, no `.env` file, no account needed.

```sh
git clone https://github.com/prajwal-vl/ECHO.git
cd ECHO
docker compose up --build
```

Open **http://localhost:3000** — the landing page, demo video, and extension download are all served from Docker.

To stop: `docker compose down`

---

## What ECHO Does

ECHO runs three things together:

| Capability | How |
|---|---|
| **Read page** | Announces all headings and labelled controls found on the current tab |
| **Find \<target\>** | Moves focus to the first element matching the spoken label |
| **Fill \<target\> with \<value\>** | Shows a plan, waits for approval, fills the field, verifies the result |
| **Local speech-to-text** | Whisper (small model) runs entirely on your machine — no cloud, no cost |
| **Local text-to-speech** | Piper TTS reads ECHO's replies aloud in English or Hindi |

Every field fill requires explicit approval. A pending action expires after 60 seconds if left unconfirmed.

---

## IRCTC Voice Demo

Open [IRCTC Train Search](https://www.irctc.co.in/nget/train-search) with the extension loaded. ECHO activates automatically, dismisses the language popup, and walks through five steps: **From → To → Date → Class → Quota**.

```
"From Bangalore to Aluva, tomorrow, AC 3 tier, ladies quota"
```

ECHO parses that in one shot, fills each field in sequence, and reads the result back. You can also answer one field at a time, correct any step, or switch to Hindi mid-conversation.

**What ECHO understands on IRCTC:**

| You say | ECHO does |
|---|---|
| Bangalore / Bengaluru / Majestic / SBC | Picks KSR Bengaluru (SBC), mentions nearby stations |
| Kerala / Karnataka / Goa *(a state name)* | Explains it's a state, offers major stations to choose from |
| Any station name, e.g. Aluva, Kasaragod | Searches IRCTC's station list, picks exact or closest match |
| tomorrow / 1 December / next Friday / in 3 days | Selects the correct date on IRCTC's calendar |
| AC first class / 2AC / sleeper / chair car / any | Selects the matching travel class |
| tatkal / ladies / senior citizen / general quota | Selects the matching booking quota |
| go back / start over / stop / search now | Corrects a step, restarts, or searches immediately |

Hindi input works the same way — say *"बेंगलुरु से केरल कल"* with Hindi selected and ECHO fills accordingly.

---

## Install the Extension

1. Click **Download extension** on the landing page (`http://localhost:3000`) — it downloads `echo-extension.zip`.
2. Extract the ZIP to a folder you can keep.
3. Open `chrome://extensions` or `edge://extensions`.
4. Enable **Developer mode** (top-right toggle).
5. Click **Load unpacked** and select the extracted folder.

Once installed, open any webpage and press **Alt + Shift + E** — or click the ECHO icon in your extensions bar.

> ECHO cannot activate on browser system pages (`chrome://`, `edge://`, Web Store, PDF viewer). Any regular website works.

---

## Languages

ECHO supports English and all **22 scheduled Indian languages** listed in the Eighth Schedule of the Constitution of India. Select your language from the ECHO panel, then choose **Examples** to see voice commands phrased in that language.

For any other language or dialect, choose **Custom language**, enter the BCP-47 locale code (e.g. `ta-IN`), and define your own three command phrases for the current tab.

The assistant UI and status messages are available in **English** and **Hindi**.

---

## How the Docker Stack Works

```
http://localhost:3000
        │
   [ Nginx — echo ]         ← Landing page, extension ZIP, demo video
        │
   /api/speak   ──────────► [ Piper TTS — voice ]    Port 8081 (EN + HI voices)
   /api/local-speech ──────► [ Whisper.cpp — speech ] Port 8080 (small model, CPU)
   /api/dictate ──────────► Wispr Flow API (optional, needs WISPR_API_KEY)
   /api/voice-ready ──────► Returns 503 "key not set" if no key provided
```

Three services, one command. Everything is self-contained on your machine.

**Environment variables** (all optional — the app starts without any):

| Variable | Default | Effect |
|---|---|---|
| `WHISPER_MODEL` | `small` | Switch to `base` or `tiny` on low-RAM machines |
| `WISPR_API_KEY` | *(empty)* | Enables cloud dictation via Wispr Flow; not required |

Copy `.env.example` to `.env` and set values only if you want to change them.

---

## Project Structure

```
ECHO/
├── extension/          # Chrome/Edge Manifest V3 source
│   ├── agent.js        # Command parser, DOM executor, IRCTC rail agent
│   ├── rail.js         # IRCTC-specific voice-guided form flow
│   ├── local-speech.js # Local Whisper dictation client
│   ├── worker.js       # Service worker — routes speak/transcribe to Docker
│   ├── record.js       # Popup recorder for dictation in a separate window
│   └── manifest.json
├── voice/              # Piper TTS server (Python, EN + HI voices)
│   ├── server.py
│   └── Dockerfile
├── dist/               # Static web app served by Docker
│   ├── index.html      # Landing page
│   ├── landing.css / landing.js
│   ├── agent.js / rail.js / local-speech.js  # Copies synced from extension/
│   ├── media/echo-demo.mp4   # Demo video (plays on "See demo")
│   └── downloads/echo-extension.zip
├── scripts/
│   └── package.py      # Regenerates extension ZIP from source
├── submission/
│   └── ECHO-pitch-deck.pdf
├── Dockerfile          # Builds the Nginx web + proxy container
├── docker-compose.yml  # Orchestrates all three services
├── voice.conf.template # Nginx reverse-proxy config (injected at runtime)
└── .env.example
```

---

## Dependencies

| Component | What it does | Fallback if unavailable |
|---|---|---|
| **Whisper.cpp** (`ggml-org/whisper.cpp`) | On-device speech recognition | Browser's built-in Web Speech API |
| **Piper TTS** | On-device spoken replies in EN / HI | Browser's `speechSynthesis` |
| **Wispr Flow API** *(optional)* | Cloud-quality dictation | Local Whisper or browser speech |
| **Nginx** | Serves the web app and proxies API calls | — |
| **Browser Web Speech API** | Fallback STT when Docker is not running | — |

No OpenAI, Google, or paid model is required anywhere in the default setup.

---

## Prototype Scope

This is a hackathon prototype, not a production product. Current limitations:

- Command vocabulary is bounded — free-form AI planning is not included.
- Supports native HTML controls (inputs, selects, buttons). Shadow DOM and cross-frame workflows are partial.
- IRCTC voice flow is a hand-crafted agent; other booking sites require custom agents.
- No user accounts, analytics, or data collection of any kind.

---

## Licence

Extension source, voice server, and landing page are original code written for this hackathon.
The **DM Sans** font is licensed under the SIL Open Font Licence 1.1 — see `dist/assets/FONT-LICENSE.txt`.
