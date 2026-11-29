(() => {
  'use strict';

  // The extension's isolated world owns this function for the current document.
  if (typeof globalThis.__echoOpenAssistant === 'function') {
    globalThis.__echoOpenAssistant();
    return;
  }

  // Each grammar contains a complete read phrase plus two editable-style templates.
  // These are deterministic command examples, not free-form translation or ASR models.
  const lexicon = [
    ['en-IN', 'English', 'Read page', 'Find {label}', 'Fill {label} with {value}'],
    ['as-IN', 'অসমীয়া · Assamese', 'পৃষ্ঠাটো পঢ়া', '{label} বিচাৰা', '{label} ত {value} লিখা'],
    ['bn-IN', 'বাংলা · Bengali', 'পাতাটি পড়ো', '{label} খুঁজে দাও', '{label} ঘরে {value} লেখো'],
    ['brx-IN', 'बर’ · Bodo', 'बिलाइखौ फराय', '{label} खौ नागिर', '{label} आव {value} लिर'],
    ['doi-IN', 'डोगरी · Dogri', 'सफा पढ़ो', '{label} तुप्पो', '{label} च {value} लिखो'],
    ['gu-IN', 'ગુજરાતી · Gujarati', 'પાનું વાંચો', '{label} શોધો', '{label} માં {value} લખો'],
    ['hi-IN', 'हिन्दी · Hindi', 'पेज पढ़ो', 'ढूँढो {label}', '{label} में {value} भरो'],
    ['kn-IN', 'ಕನ್ನಡ · Kannada', 'ಪುಟವನ್ನು ಓದಿ', '{label} ಹುಡುಕಿ', '{label} ನಲ್ಲಿ {value} ಬರೆಯಿರಿ'],
    ['ks-IN', 'کٲشُر · Kashmiri', 'صفحہ پَرِو', '{label} ژھارِو', '{label} منز {value} لِکھِو'],
    ['kok-IN', 'कोंकणी · Konkani', 'पान वाच', '{label} सोद', '{label} हातूंत {value} बरय'],
    ['mai-IN', 'मैथिली · Maithili', 'पन्ना पढ़ू', '{label} खोजू', '{label} मे {value} लिखू'],
    ['ml-IN', 'മലയാളം · Malayalam', 'പേജ് വായിക്കുക', '{label} കണ്ടെത്തുക', '{label} എന്നിടത്ത് {value} എഴുതുക'],
    ['mni-IN', 'মৈতৈলোন্ · Manipuri', 'লামাই পারো', '{label} থিবিয়ু', '{label} দা {value} ইরো'],
    ['mr-IN', 'मराठी · Marathi', 'पान वाचा', '{label} शोधा', '{label} मध्ये {value} लिहा'],
    ['ne-IN', 'नेपाली · Nepali', 'पृष्ठ पढ्नुहोस्', '{label} खोज्नुहोस्', '{label} मा {value} लेख्नुहोस्'],
    ['or-IN', 'ଓଡ଼ିଆ · Odia', 'ପୃଷ୍ଠା ପଢ଼ନ୍ତୁ', '{label} ଖୋଜନ୍ତୁ', '{label} ରେ {value} ଲେଖନ୍ତୁ'],
    ['pa-IN', 'ਪੰਜਾਬੀ · Punjabi', 'ਸਫ਼ਾ ਪੜ੍ਹੋ', '{label} ਲੱਭੋ', '{label} ਵਿੱਚ {value} ਲਿਖੋ'],
    ['sa-IN', 'संस्कृतम् · Sanskrit', 'पृष्ठं पठ', '{label} अन्विष्य', '{label} मध्ये {value} लिख'],
    ['sat-IN', 'ᱥᱟᱱᱛᱟᱲᱤ · Santali', 'ᱥᱟᱦᱴᱟ ᱯᱟᱲᱦᱟᱣ ᱢᱮ', '{label} ᱥᱮᱸᱫᱽᱨᱟ ᱢᱮ', '{label} ᱨᱮ {value} ᱚᱞ ᱢᱮ'],
    ['sd-IN', 'سنڌي · Sindhi', 'صفحو پڙهو', '{label} ڳوليو', '{label} ۾ {value} لکو'],
    ['ta-IN', 'தமிழ் · Tamil', 'பக்கத்தைப் படி', '{label} தேடு', '{label} இல் {value} எழுது'],
    ['te-IN', 'తెలుగు · Telugu', 'పేజీ చదవండి', '{label} వెతకండి', '{label} లో {value} వ్రాయండి'],
    ['ur-IN', 'اردو · Urdu', 'صفحہ پڑھیں', '{label} تلاش کریں', '{label} میں {value} لکھیں']
  ];

  const host = document.createElement('div');
  host.id = 'echo-accessibility-assistant';
  host.setAttribute('lang', 'en');
  document.documentElement.append(host);
  const shadow = host.attachShadow({mode: 'closed'});
  shadow.innerHTML = `
    <style>
      :host{all:initial;position:fixed;z-index:2147483647;bottom:20px;right:20px;font:16px/1.45 system-ui,sans-serif;color:#181726}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      button,select,input{font:inherit;color:inherit}
      button,select{cursor:pointer}
      button{border:1px solid #d1cfe0;background:#fff;border-radius:10px;padding:8px 12px}
      button:hover{border-color:#6650b7;background:#f3efff}
      :focus-visible{outline:3px solid #7151d8;outline-offset:2px}
      .orb,.primary{background:#34265b;color:white;border-color:#34265b}
      .orb{display:flex;align-items:center;gap:9px;margin-left:auto;padding:12px 18px;border-radius:40px;box-shadow:0 4px 20px #241c4033;font-weight:650}
      .orb:hover,.primary:hover{color:white;background:#483375}
      .bars{display:inline-flex;align-items:center;gap:3px;height:21px;color:#c5b2ff}
      .bars i{width:3px;height:9px;border-radius:2px;background:currentColor}.bars i:nth-child(2){height:17px}.bars i:nth-child(3){height:22px}.bars i:nth-child(4){height:13px}
      .panel{width:min(360px,calc(100vw - 32px));background:#fbfaff;border:1px solid #d5cfe3;border-radius:20px;box-shadow:0 12px 64px #281b4538;overflow:auto;max-height:calc(100dvh - 32px);text-align:left}
      header{display:flex;align-items:center;gap:11px;background:#282038;color:white;padding:16px}
      header strong{font-size:18px;flex:1}header button{background:transparent;border-color:#7a7289;color:white}header button:hover{background:#41384f}
      main{padding:16px}.tools,.actions,.quick{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .tools{justify-content:space-between;margin-bottom:14px}
      .custom{margin:0 0 12px;border:1px solid #cec9d9;border-radius:10px}.custom legend{font-size:14px}.tools select{max-width:175px}
      select{border-radius:7px;background:white;padding:6px;border:1px solid #cec9d9}
      label{font-size:14px}
      input[type=text]{display:block;width:100%;border:1px solid #b8afce;border-radius:9px;padding:10px;margin:5px 0 9px;background:white}
      .quick{margin:12px 0}.quick button{font-size:14px}
      .status{color:#392f4f;font-size:15px;white-space:pre-line;overflow-wrap:anywhere;margin:0;padding:12px;border-left:3px solid #997edf;background:#f0ebf8;border-radius:4px}
      .approval{margin-top:10px}.foot{font-size:13px;color:#544963;margin:12px 0 0}
      @media(max-width:460px){:host{right:12px;bottom:12px}.panel{max-height:calc(100dvh - 24px)}}
    </style>
    <button type="button" class="orb" aria-expanded="false"><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Open ECHO</button>
    <section class="panel" role="dialog" aria-label="ECHO voice assistant" hidden>
      <header><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>ECHO</strong><button type="button" id="close">Close</button></header>
      <main>
        <div class="tools"><label><span id="lang-label">Language</span> <select id="lang"></select></label><label><input type="checkbox" id="speak"> <span id="sound-label">Read replies</span></label></div>
        <fieldset class="custom" hidden><legend>Custom commands for this tab</legend>
          <label>Speech locale <input id="custom-locale" type="text" placeholder="fr-FR" maxlength="35"></label>
          <label>Read phrase <input id="custom-read" type="text" placeholder="Lis la page" maxlength="90"></label>
          <label>Find phrase with {label} <input id="custom-find" type="text" placeholder="Trouve {label}" maxlength="90"></label>
          <label>Fill phrase with {label} and {value} <input id="custom-fill" type="text" placeholder="Remplis {label} avec {value}" maxlength="100"></label>
          <button type="button" id="apply-custom">Apply phrases</button></fieldset>
        <form><label id="cmd-label" for="cmd">Your command</label><input id="cmd" type="text" autocomplete="off" maxlength="240" placeholder="Find a button or read this page"><div class="actions"><button type="button" id="mic" class="primary">Speak</button><button type="submit" id="send">Run command</button><button type="button" id="stop">Stop</button></div></form>
        <div class="quick"><button type="button" id="read">Read page</button><button type="button" id="help">Examples</button></div>
        <p class="status" role="status" aria-live="polite"></p>
        <div class="actions approval" hidden><button type="button" id="approve" class="primary">Approve once</button><button type="button" id="cancel">Cancel</button></div>
        <p class="foot" id="privacy">Voice uses your browser’s speech service and may send audio to its provider. Typing works offline.</p>
      </main>
    </section>`;

  const $ = (selector) => shadow.querySelector(selector);
  const locales = new Map(lexicon.map(row => [row[0], row]));
  const languageSelect = $('#lang');
  for (const [code, name] of [...lexicon, ['custom', 'Custom language…']]) {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = name;
    languageSelect.append(option);
  }
  let custom;
  function grammar() {
    return languageSelect.value === 'custom' ? custom : locales.get(languageSelect.value);
  }
  function locale() { return grammar()?.[0] || 'en-IN'; }
  let recognition;
  let pending;
  let revision = 0;
  let previousFocus;
  let opened = false;
  function hi() { return $('#lang').value === 'hi-IN'; }
  function local(en, hindi) { return hi() ? hindi : en; }
  function setStatus(message) {
    $('.status').textContent = message;
    if ($('#speak').checked && 'speechSynthesis' in window) {
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = locale();
      speechSynthesis.speak(utterance);
    }
  }
  function stopListening() {
    if (recognition) {
      const active = recognition;
      recognition = null;
      active.onresult = null;
      active.onerror = null;
      active.onend = null;
      active.abort();
    }
    $('#mic').textContent = local('Speak', 'बोलें');
  }
  function reset() {
    revision++;
    pending = null;
    $('.approval').hidden = true;
    stopListening();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  function open() {
    if (!opened) previousFocus = document.activeElement;
    opened = true;
    $('.panel').hidden = false;
    $('.orb').hidden = true;
    $('.orb').setAttribute('aria-expanded', 'true');
    $('#cmd').focus();
  }
  function close() {
    reset();
    opened = false;
    $('.panel').hidden = true;
    $('.orb').hidden = false;
    $('.orb').setAttribute('aria-expanded', 'false');
    setStatus(local('Ready for a command.', 'आदेश के लिए तैयार।'));
    if (previousFocus?.isConnected && previousFocus !== host && previousFocus !== document.body) previousFocus.focus();
    else $('.orb').focus();
  }
  function cancel() {
    reset();
    setStatus(local('Stopped. Any pending approval has been cleared.', 'रोक दिया गया। लंबित अनुमति हटा दी गई है।'));
  }
  const clean = (s) => (s || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  const norm = (s) => clean(s).toLocaleLowerCase();
  const sensitive = /password|passcode|one.time|\botp\b|pin.?code|\bpin\b|bank|credit|debit|card|security.code|account.number|aadhaar|aadhar|payment|secret|पासवर्ड|ओटीपी|भुगतान/i;
  function visible(el) {
    const style = getComputedStyle(el);
    return el.isConnected && !!el.getClientRects().length && style.visibility !== 'hidden' &&
      !el.closest('[hidden],[inert],[aria-hidden="true"]');
  }
  function label(el) {
    const refs = (el.getAttribute('aria-labelledby') || '').split(/\s+/)
      .map(id => id && document.getElementById(id)?.textContent).filter(Boolean).join(' ');
    return clean(refs || el.getAttribute('aria-label') ||
      Array.from(el.labels || []).map(l => l.textContent).join(' ') ||
      (el.matches('input,textarea') ? el.getAttribute('placeholder') : el.textContent) ||
      el.getAttribute('title')).slice(0, 100);
  }
  function fields() {
    return [...document.querySelectorAll('input:not([type]), input[type=text i], input[type=search i], textarea')].filter(el =>
      visible(el) && !el.matches(':disabled,[readonly],[aria-disabled=true]') &&
      !sensitive.test([el.name, el.id, label(el), el.autocomplete, el.placeholder].join(' ')) &&
      !el.form?.querySelector('input[type=password],input[autocomplete^="cc-"],input[autocomplete="one-time-code"]'));
  }
  function controls() {
    return [...document.querySelectorAll('button,a[href],input:not([type=password]),select,textarea,[role=button]')]
      .filter(el => visible(el) && !el.matches(':disabled,[aria-disabled=true]') && label(el) && !sensitive.test(label(el)));
  }
  function resolve(list, wanted) {
    const targets = Array.isArray(wanted) ? wanted.map(norm) : [norm(wanted)];
    const exact = list.filter(el => targets.includes(norm(label(el))));
    const candidates = exact.length ? exact : list.filter(el => targets.some(t => norm(label(el)).includes(t)));
    if (candidates.length !== 1) {
      throw new Error(candidates.length ? local('Several controls matched. Use a more specific label.', 'कई विकल्प मिले। अधिक स्पष्ट नाम दें।') :
        local('I could not find a matching visible control. Use Read page to inspect the labels.', 'मेल खाता नियंत्रण नहीं मिला। पेज पढ़कर नाम देखें।'));
    }
    return candidates[0];
  }
  function readPage() {
    const headings = [...document.querySelectorAll('h1,h2,h3,[role=heading]')].filter(visible)
      .map(el => clean(el.textContent).slice(0, 100)).filter(Boolean).slice(0, 5);
    const names = [...new Set(controls().map(label))].slice(0, 10);
    setStatus([document.title, headings.length && local('Headings: ', 'शीर्षक: ') + headings.join(' · '),
      names.length && local('Controls: ', 'नियंत्रण: ') + names.join(' · ')].filter(Boolean).join('\n') || local('No page headings or controls found.', 'कोई शीर्षक या नियंत्रण नहीं मिला।'));
  }
  function fieldStep(target, value) {
    if (!clean(value) || clean(value).length > 120 || sensitive.test(value)) {
      throw new Error(local('Use a short, non-sensitive field value.', 'छोटा, गैर-संवेदनशील मान दें।'));
    }
    const original = resolve(fields(), target);
    return {target, original, originalLabel: norm(label(original)), value: clean(value)};
  }
  function makePlan(step, message) {
    pending = {step, url: location.href, expires: Date.now() + 60000};
    setStatus(message + '\n' + local('Approve this plan once within 60 seconds.', '60 सेकंड के अंदर इस योजना को एक बार अनुमति दें।'));
    $('.approval').hidden = false;
    $('#approve').focus();
  }
  function examples() {
    const selected = grammar();
    if (!selected) { setStatus('Enter a locale and three command phrases, then select Apply phrases.'); return; }
    const exampleField = fields().find(el => label(el));
    const sample = exampleField ? label(exampleField) : 'Search';
    const commands = selected.slice(2).map(pattern => pattern.replace('{label}', sample).replace('{value}', 'example'));
    setStatus(commands.join('\n'));
  }
  function templateMatch(pattern, command) {
    const slots = [];
    const source = clean(pattern).split(/(\{label\}|\{value\})/).map(part => {
      if (part === '{label}' || part === '{value}') {
        slots.push(part.slice(1,-1));
        return '(.+?)';
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
    const match = new RegExp('^' + source + '$', 'iu').exec(command);
    return match ? Object.fromEntries(slots.map((slot,i) => [slot,match[i+1]])) : null;
  }
  function applyCustom() {
    reset();
    try {
      const code = Intl.getCanonicalLocales($('#custom-locale').value.trim())[0];
      const read = clean($('#custom-read').value);
      const find = clean($('#custom-find').value);
      const fill = clean($('#custom-fill').value);
      const placeholders = pattern => (pattern.match(/\{[^}]*\}/g) || []).sort().join(' ');
      if (!code || !read || placeholders(read) || placeholders(find) !== '{label}' ||
          placeholders(fill) !== '{label} {value}' || !find.replace('{label}', '').trim() ||
          !fill.replace(/\{label\}|\{value\}/g, '').trim()) throw Error();
      custom = [code,'Custom',read,find,fill];
      examples();
    } catch {
      setStatus('Use a valid speech locale and include each indicated placeholder exactly once. Include a command word in each phrase.');
    }
  }
  function run(raw) {
    reset();
    let cmd = clean(raw).replace(/[.!?।؟۔]+$/, '');
    if (!cmd) { examples(); return; }
    try {
      const selected = grammar();
      if (selected) {
        if (norm(cmd) === norm(selected[2])) { readPage(); return; }
        const fillMatch = templateMatch(selected[4], cmd);
        const findMatch = fillMatch ? null : templateMatch(selected[3], cmd);
        if (fillMatch) {
          const step = fieldStep(fillMatch.label, fillMatch.value);
          makePlan(step, local('Enter ', 'दर्ज करें: ') + '“' + step.value + '” → ' + label(step.original));
          return;
        }
        if (findMatch) cmd = 'Find ' + findMatch.label;
      }
      if (/^(stop|cancel|रुको|रोकें|रोक दो)$/i.test(cmd)) { cancel(); return; }
      if (/^(help|examples|मदद)$/i.test(cmd)) { examples(); return; }
      if (/^(read( (this|the))?( page)?|पेज पढ़ो|पेज पढ़ें|पृष्ठ पढ़ें|यह पेज पढ़ो)$/i.test(cmd)) { readPage(); return; }
      const find = cmd.match(/^(?:find|focus|locate|ढूँढो|खोजें)\s+(.+)$/i);
      if (find) {
        const el = resolve(controls(), find[1]);
        el.focus({preventScroll: true});
        el.scrollIntoView({block:'center', behavior:'instant'});
        setStatus(local('Located ', 'मिला: ') + label(el));
        return;
      }
      const fill = cmd.match(/^(?:fill|set)\s+(.+?)\s+(?:with|to)\s+(.+)$/i) || cmd.match(/^(.+?)\s+में\s+(.+?)\s+(?:भरो|भरें)$/);
      if (fill) {
        const step = fieldStep(fill[1], fill[2]);
        makePlan(step, local('Enter ', 'दर्ज करें: ') + '“' + step.value + '” → ' + label(step.original));
        return;
      }
      setStatus(local('I did not recognize that command. Choose Examples to see supported phrases.', 'यह आदेश समझ में नहीं आया। समर्थित आदेश देखने के लिए उदाहरण चुनें।'));
    } catch (error) { setStatus(error.message); }
  }
  function fillField(el, text) {
    const prototype = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(el, text);
    el.dispatchEvent(new Event('input', {bubbles:true}));
    el.dispatchEvent(new Event('change', {bubbles:true}));
  }
  const wait = ms => new Promise(done => setTimeout(done, ms));
  async function approve() {
    const plan = pending;
    if (!plan) return;
    pending = null;
    $('.approval').hidden = true;
    if (Date.now() > plan.expires || plan.url !== location.href) {
      setStatus(local('This approval expired. Repeat your command.', 'अनुमति समाप्त। फिर आदेश दें।'));
      return;
    }
    const current = ++revision;
    const {step} = plan;
    try {
      const el = resolve(fields(), step.target);
      if (norm(label(el)) !== step.originalLabel) {
        throw new Error(local('The target changed. Review a fresh plan.', 'लक्ष्य बदल गया। नई योजना की समीक्षा करें।'));
      }
      const recovered = el !== step.original;
      fillField(el, step.value);
      await wait(50);
      if (current !== revision) return;
      const fresh = resolve(fields(), step.target);
      if (location.href !== plan.url || fresh.value !== step.value) {
        throw new Error(local('The input did not keep the requested value.', 'फ़ील्ड में मान की पुष्टि नहीं हुई।'));
      }
      setStatus((recovered ? local('Recovered the moved control by its label.\n', 'बदले हुए नियंत्रण को नाम से फिर खोजा।\n') : '') +
        local('Verified on the page:\n', 'पेज पर पुष्टि हुई:\n') + label(fresh) + ' = ' + fresh.value);
    } catch (error) {
      if (current === revision) setStatus(error.message);
    }
  }
  function listen() {
    if (recognition) { stopListening(); return; }
    reset();
    if (!grammar()) { examples(); return; }
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      setStatus(local('Speech input is unavailable in this browser. Type a command below Language.', 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। अपना आदेश लिखें।'));
      $('#cmd').focus();
      return;
    }
    const active = new Speech();
    active.lang = locale();
    active.interimResults = false;
    active.continuous = false;
    active.onresult = event => {
      if (recognition !== active) return;
      const transcript = event.results[event.resultIndex][0].transcript;
      $('#cmd').value = transcript;
      run(transcript);
    };
    active.onerror = event => {
      if (recognition !== active) return;
      stopListening();
      setStatus(local('Speech input ended (' + event.error + '). You can type the same command.', 'वॉइस इनपुट बंद हुआ (' + event.error + ')। आदेश लिखें।'));
    };
    active.onend = () => {
      if (recognition !== active) return;
      recognition = null;
      $('#mic').textContent = local('Speak', 'बोलें');
      setStatus(local('Listening ended. Speak again or type a command.', 'सुनना समाप्त। फिर बोलें या आदेश लिखें।'));
    };
    recognition = active;
    $('#mic').textContent = local('End listening', 'सुनना बंद करें');
    // Do not speak while recording: that could feed commands into the microphone.
    $('.status').textContent = local('Listening…', 'सुन रहा है…');
    try { active.start(); } catch {
      stopListening();
      setStatus(local('The microphone could not start. Type your command.', 'माइक्रोफ़ोन उपलब्ध नहीं है। आदेश लिखें।'));
    }
  }
  function languageChanged() {
    reset();
    host.lang = hi() ? 'hi' : 'en';
    $('.custom').hidden = languageSelect.value !== 'custom';
    for (const [id, english, hindi] of [
      ['lang-label', 'Language', 'भाषा'], ['sound-label', 'Read replies', 'जवाब सुनें'],
      ['cmd-label', 'Your command', 'आपका आदेश'], ['mic', 'Speak', 'बोलें'],
      ['send','Run command','आदेश चलाएँ'], ['stop','Stop','रोकें'],
      ['read','Read page','पेज पढ़ें'], ['help','Examples','उदाहरण'],
      ['approve','Approve once','एक बार अनुमति दें'], ['cancel','Cancel','रद्द करें'],
      ['close','Close','बंद करें'], ['privacy','Voice uses your browser’s speech service and may send audio to its provider. Typing works offline.',
        'आवाज़ आपके ब्राउज़र की स्पीच सेवा को भेजी जा सकती है। लिखित आदेश ऑफ़लाइन चलते हैं।']
    ]) $('#' + id).textContent = local(english,hindi);
    $('#cmd').placeholder = local('Find a button or read this page','कोई बटन ढूँढें या पेज पढ़ें');
    setStatus(local('Ready for a command.', 'आदेश के लिए तैयार।'));
  }
  $('.orb').addEventListener('click', open);
  $('#close').addEventListener('click', close);
  $('#cmd').addEventListener('input', () => {
    if (pending) {
      reset();
      setStatus(local('Command edited. Run it to review a new plan.', 'आदेश बदला है। नई योजना देखने के लिए इसे चलाएँ।'));
    }
  });
  $('form').addEventListener('submit', event => { event.preventDefault(); run($('#cmd').value); });
  $('#read').addEventListener('click', () => run('read page'));
  $('#help').addEventListener('click', () => { reset(); examples(); });
  $('#mic').addEventListener('click', listen);
  $('#lang').addEventListener('change', () => { languageChanged(); examples(); });
  $('#apply-custom').addEventListener('click', applyCustom);
  $('#stop').addEventListener('click', cancel);
  $('#cancel').addEventListener('click', cancel);
  $('#approve').addEventListener('click', approve);
  $('#speak').addEventListener('change', () => {
    if (!$('#speak').checked && 'speechSynthesis' in window) speechSynthesis.cancel();
  });
  window.addEventListener('keydown', event => {
    if (opened && event.key === 'Escape') { cancel(); close(); }
  },true);
  window.addEventListener('pagehide', reset);
  globalThis.__echoOpenAssistant = open;
  languageChanged();
  open();
})();
