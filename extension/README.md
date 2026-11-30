# ECHO browser extension

Extract the ZIP to a folder. In Chrome, open `chrome://extensions`. In Edge, open `edge://extensions`. Turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Open an ordinary website, then click ECHO in the extensions menu. You can also use Alt+Shift+E if the shortcut is available.

## IRCTC train search

On https://www.irctc.co.in/nget/train-search, ECHO opens automatically in train-search mode. Select **Start talking** once and allow the microphone. ECHO then asks for From, To, Date, Class and Quota, fills each with IRCTC's own controls and presses Search Trains. City names map to their main station (Bangalore → SBC); a state such as Kerala produces a short list of its stations to choose from. Say “stop” to pause, “change from” to fix a station or “start over” to restart. **More tools** shows the general commands below.

## Use a command

Pick a language and select **Examples**. ECHO shows three phrases using a field label from the current page when available. **Speak** requests browser speech input. You can also type the phrase and choose **Run command**.

- **Read** lists the page title and up to five visible headings and ten control labels.
- **Find** locates a visible matching control, scrolls it into view and attempts to focus it.
- **Fill** proposes a change to a visible, editable plain-text field. **Approve once** authorizes that change for up to 60 seconds. ECHO finds the field again by its label and checks its value after writing. **Cancel**, **Stop** or Escape clears the pending approval.

## Languages

Commands and speech locale selection cover English and the 22 scheduled Indian languages: Assamese, Bengali, Bodo, Dogri, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam, Manipuri, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu and Urdu. Each preset recognizes the three displayed phrase patterns. Use the field label in the language shown on the website. The panel and replies use Hindi when Hindi is selected and English otherwise.

Choose **Custom language…** to enter another speech locale (for example, `fr-FR`) and your own read, find and fill phrases. Include `{label}` in the find phrase and both `{label}` and `{value}` in the fill phrase. Select **Apply phrases**. These settings last until the document reloads.

Typed commands run locally without keys. Browser speech input may use an online provider and requires browser, microphone and language support. Installed voices determine speech output. Scripted DOM checks exercised the three phrase patterns for all 23 presets and the speech locale passed to a simulated recognizer. Live recognition, regional pronunciation and native-speaker validation across the language list remain unverified.

## Scope

ECHO activates in the top document of the current tab. Browser-protected pages restrict extension access. Complex widgets, canvases, frames and closed shadow roots can hide controls from the assistant. ECHO handles ordinary DOM labels and declines ambiguous targets. Password and payment controls are excluded. Keep private information out of voice and text commands.
