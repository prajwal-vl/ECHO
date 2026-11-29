# ECHO — Voice accessibility for the web

ECHO is a hackathon prototype for English and Hindi speakers who need help navigating desktop websites. Its Manifest V3 extension reads page headings, locates labelled controls and fills supported text fields after approval. A self-contained Bharat Rail voice lab demonstrates a route search, layout recovery and outcome verification.

## Start the app

With Git and Docker Compose installed:

```sh
git clone https://github.com/prajwal-vl/ECHO.git
cd ECHO
docker compose up --build
```

Open [the landing page](http://localhost:3000) or [the voice lab](http://localhost:3000/demo/). The app requires no API keys, account, environment variables, or .env file. Docker needs internet on the first run to fetch nginx. Stop with `docker compose down`.

## Try it in under a minute

1. Open the voice lab and select **Open ECHO**. Select **Speak** and say “Search trains from Delhi to Jaipur”. You can also type it or select **Use example command**. In Hindi, try “दिल्ली से जयपुर तक ट्रेन खोजो”.
2. Read the proposed route. Select **Change form layout**, then **Approve once** within 60 seconds.
3. Check the two departures shown and ECHO’s result message. Select a train to review its fictional fare. A reservation requires a separate manual confirmation.
4. Try the same plan again and select **Cancel** to dismiss it before execution.

## Install the extension

Download the ZIP from the landing page, extract it, then visit `chrome://extensions` or `edge://extensions`. Enable **Developer mode**, select **Load unpacked** and choose the folder containing manifest.json. From a source clone you may choose the extension directory directly. On an ordinary webpage, open ECHO from the extensions menu or press Alt+Shift+E. Protected browser pages restrict activation.

Try “Read page”, “Find Search” or “Fill City with Jaipur” on a page with the corresponding labelled controls. Select **Read replies** for spoken feedback. The train-search command is available in the embedded rail lab. Extension activation grants access to the current tab.

## Dependencies and limits

- The same local parser and DOM executor power the extension and embedded lab. Labels, roles and visible fields guide matching. Missing or ambiguous targets produce an explanation. A one-use approval expires after 60 seconds.
- Speech recognition depends on the browser, microphone permission, language support and, for some browser speech providers, an internet connection. Audio may be processed by that provider. Typed commands use the same parser and work offline once loaded. Optional spoken replies use the browser’s speech synthesis.
- This release supports a bounded command vocabulary and native controls. Free-form AI planning, full-page translation, cross-frame workflows and production bookings are outside the prototype. The demo timetable and reservations are fictional. No backend, user account, analytics or paid model is required.

## Source and distribution

- `extension/` contains the installable source, toolbar worker and shared assistant.
- `dist/` contains the landing page, original landscape artwork and interactive rail lab.
- `scripts/package.py` regenerates the committed download ZIP and embedded assistant after an extension change. Run `python3 scripts/package.py` before rebuilding Docker.
- [Pitch deck](submission/echo-pitch.pdf) and [recorded walkthrough](submission/echo-demo.mp4).

The DM Sans font license is included in dist/assets/FONT-LICENSE.txt.
