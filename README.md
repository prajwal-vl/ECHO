# ECHO — Voice accessibility for the web

ECHO is a hackathon prototype for people who use voice commands to navigate desktop websites. Its Manifest V3 extension reads page headings, locates labelled controls and fills supported text fields after approval.

[Open ECHO and watch the demo](https://echo-voice-access.daintyseahorse33.chatgpt.site).

## Start the app

With Git and Docker Compose installed:

```sh
git clone https://github.com/prajwal-vl/ECHO.git
cd ECHO
docker compose up --build
```

Open [the landing page](http://localhost:3000). The app requires no API keys, account, environment variables, or .env file. Docker needs internet on the first run to fetch nginx. Stop with `docker compose down`.

## Try it in under a minute

1. On the landing page, select **See demo** to play the captioned walkthrough.
2. To try the extension yourself, install it below and open a normal website.
3. Select **Examples** to see commands for your language. Find a labelled control or fill a supported field, review the plan, then approve or cancel.

## IRCTC train search by voice (prototype demo)

Open [IRCTC train search](https://www.irctc.co.in/nget/train-search) with the extension installed. ECHO opens by itself, closes IRCTC's language popup and shows a five-step checklist: From, To, Date, Class and Quota.

1. Select **Start talking** once and allow the microphone for irctc.co.in. After that, the conversation is hands-free: ECHO asks a question, listens, fills the form and asks the next question.
2. Say everything at once or one answer at a time, for example: “From Bangalore to Kerala tomorrow, AC first class, ladies quota.”
3. When every field is filled, ECHO selects **Search Trains** and reads out the first trains found.

What the agent understands:

| You say | ECHO does |
|---|---|
| Bangalore, Bengaluru, Majestic, S B C | Picks KSR Bengaluru (SBC) and mentions the other Bengaluru stations |
| Kerala, Karnataka, Goa… (a state) | Says it is a state and offers its main stations. Answer “Aluva”, “second” or a code, or tap a choice |
| Any other station name, e.g. Aluva, Kasaragod | Searches IRCTC's own station list and picks the exact match, or asks when several match |
| tomorrow, day after tomorrow, 1 December, 5th, next Friday, in 3 days | Picks the date on IRCTC's calendar. Dates beyond IRCTC's booking window get a clear explanation |
| AC first class, second AC, AC 3 tier, 3 economy, sleeper, chair car, any class | Selects the matching class |
| ladies, girl to girl, women, tatkal, premium tatkal, senior citizen, general | Selects the matching quota |
| change from, change to, go back, start over, search, stop | Corrects a step, restarts, searches now or pauses listening |

Typing in the same box works the same way. Hindi (for example “बेंगलुरु से केरल कल”) is understood when Hindi is selected. Voice input uses the browser's speech service (Chrome or Edge, online). If that service is unreachable and the Docker stack is running, ECHO switches to local Whisper and stops recording automatically after a pause.

## Install the extension

Download the ZIP from the landing page, extract it, then visit `chrome://extensions` or `edge://extensions`. Enable **Developer mode**, select **Load unpacked** and choose the folder containing manifest.json. From a source clone you may choose the extension directory directly. On an ordinary webpage, open ECHO from the extensions menu or press Alt+Shift+E. Protected browser pages restrict activation.

Try “Read page”, “Find Search” or “Fill City with Jaipur” on a page with the corresponding labelled controls. Select **Read replies** for spoken feedback. Extension activation grants access to the current tab.

## Languages

Select English or any of India’s 22 scheduled languages for built-in read, find and fill commands. Choose **Examples** for phrases in the selected language. For another language, choose **Custom language**, enter its speech locale and define your three command phrases for the current tab. Browser speech availability varies by locale. The assistant interface and status messages are available in English and Hindi.

## Dependencies and limits

- The extension uses a local command parser and DOM executor. Labels, roles and visible fields guide matching. Missing or ambiguous targets produce an explanation. A one-use approval expires after 60 seconds.
- Speech recognition depends on the browser, microphone permission, language support and, for some browser speech providers, an internet connection. Audio may be processed by that provider. Typed commands use the same parser and work offline once loaded. Optional spoken replies use the browser’s speech synthesis.
- This release supports a bounded command vocabulary and native controls. Free-form AI planning, full-page translation, cross-frame workflows and production bookings are outside the prototype. No backend, user account, analytics or paid model is required.

## Source and distribution

### Docker speech and low-cost hosting

On IRCTC, **Start talking** sends microphone audio through the extension to ECHO's local Docker server on port 3000. Compose loads multilingual Whisper small on CPU. First startup downloads the model. Subsequent starts reuse the Docker volume. For a machine with limited memory, set `WHISPER_MODEL=base` in a local `.env` file and run `docker compose up -d`. Spoken replies use the voices installed in the user's browser or operating system.

For a free public landing page, publish the contents of `dist/` on a static host. This includes the demo and the extension ZIP. Each person using IRCTC voice dictation runs Compose on their own computer. This avoids a hosted speech server and per-minute charges. A remote Docker host alone will not redirect the installed extension's loopback requests.

- `extension/` contains the installable source, toolbar worker and shared assistant.
- `dist/` contains the landing page, wind-swept landscape artwork and recorded walkthrough.
- `scripts/package.py` regenerates the committed download ZIP after an extension change. Run `python3 scripts/package.py` before rebuilding Docker.
- [Pitch deck](submission/echo-pitch.pdf) and [recorded walkthrough](submission/echo-demo.mp4).

The DM Sans font license is included in dist/assets/FONT-LICENSE.txt.
