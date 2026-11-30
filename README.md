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

For interactive city dictation, open [the practice form](http://localhost:3000/practice.html)
in Edge or Chrome. Start the assistant, select a language, select Speak and allow the microphone.
Say a city and select Finish dictation. Review the transcript and approve the field change.
The practice form records up to 30 seconds per turn and sends the audio to a local whisper.cpp
CPU server through nginx. First startup downloads the multilingual base model into the
Compose volume. Later starts reuse it. This path requires no API key. For startup diagnostics
run `docker compose logs speech`. The extension on other websites uses browser speech recognition.

1. On the landing page, select **See demo** to play the captioned walkthrough.
2. To try the extension yourself, install it below and open a normal website.
3. Select **Examples** to see commands for your language. Find a labelled control or fill a supported field, review the plan, then approve or cancel.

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

- `extension/` contains the installable source, toolbar worker and shared assistant.
- `dist/` contains the landing page, wind-swept landscape artwork and recorded walkthrough.
- `scripts/package.py` regenerates the committed download ZIP after an extension change. Run `python3 scripts/package.py` before rebuilding Docker.
- [Pitch deck](submission/echo-pitch.pdf) and [recorded walkthrough](submission/echo-demo.mp4).

The DM Sans font license is included in dist/assets/FONT-LICENSE.txt.
