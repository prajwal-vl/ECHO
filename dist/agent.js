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
      header{position:sticky;top:0;z-index:1;cursor:grab;touch-action:none;user-select:none}
      header strong{font-size:18px;flex:1}header button{background:transparent;border-color:#7a7289;color:white}header button:hover{background:#41384f}
      .panel{max-width:calc(100vw - 16px);box-shadow:0 2px 5px #211a3026,0 12px 34px #211a303b}
      .panel.moving{box-shadow:0 4px 9px #211a3024,0 22px 48px #211a3055}
      .moving header{cursor:grabbing}
      .panel.compact{height:auto!important;width:245px!important}.compact main,.compact #size{display:none}
      #size{position:sticky;bottom:0;float:right;margin:0 5px 4px 0;padding:2px 8px;cursor:nwse-resize;touch-action:none}
      main{padding:16px}.tools,.actions,.quick{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .tools{justify-content:space-between;margin-bottom:14px}
      .custom{margin:0 0 12px;border:1px solid #cec9d9;border-radius:10px}.custom legend{font-size:14px}.tools select{max-width:175px}
      select{border-radius:7px;background:white;padding:6px;border:1px solid #cec9d9}
      label{font-size:14px}
      input[type=text]{display:block;width:100%;border:1px solid #b8afce;border-radius:9px;padding:10px;margin:5px 0 9px;background:white}
      .quick{margin:12px 0}.quick button{font-size:14px}
      .status{color:#392f4f;font-size:15px;white-space:pre-line;overflow-wrap:anywhere;margin:0;padding:12px;border-left:3px solid #997edf;background:#f0ebf8;border-radius:4px}
      .approval{margin-top:10px}.foot{font-size:13px;color:#544963;margin:12px 0 0}
      .panel.railmode{width:min(390px,calc(100vw - 32px))}
      .trip-title{display:flex;align-items:center;gap:8px;font-weight:650;margin:0 0 12px}
      .tag{font-size:12px;letter-spacing:.06em;background:#213d7a;color:white;border-radius:6px;padding:2px 7px}
      .steps{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:6px}
      .steps li{display:grid;grid-template-columns:22px 62px 1fr;align-items:center;gap:6px;padding:7px 9px;border:1px solid #e2ddeb;border-radius:10px;background:white;font-size:14px}
      .steps li b{font-weight:600;color:#4a4060}.steps li span.v{color:#181726;overflow-wrap:anywhere}.steps li span.v:empty::before{content:'—';color:#9a93a8}
      .steps li i{width:18px;height:18px;border-radius:50%;border:2px solid #c9c2d8;display:grid;place-items:center;font-style:normal;font-size:11px;color:white}
      .steps li.done i{background:#2f7d4f;border-color:#2f7d4f}.steps li.done i::before{content:'✓'}
      .steps li.current{border-color:#7151d8;box-shadow:0 0 0 2px #7151d833}.steps li.current i{border-color:#7151d8;background:#efeaff}
      .voice{display:flex;align-items:center;gap:12px;margin:0 0 10px}
      .talk{display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:40px;background:#34265b;color:white;border-color:#34265b;font-weight:650}
      .talk:hover{background:#483375;color:white}.talk[aria-pressed=true]{background:#b3261e;border-color:#b3261e}
      .talk .dot{width:10px;height:10px;border-radius:50%;background:#c5b2ff}
      .talk[aria-pressed=true] .dot{background:white;animation:pulse 1.1s ease-in-out infinite}
      @keyframes pulse{50%{transform:scale(1.6);opacity:.5}}
      @media(prefers-reduced-motion:reduce){.talk .dot{animation:none!important}}
      .talk-state{font-size:13px;color:#544963}.talk-state.listening{color:#b3261e;font-weight:600}
      .heard{min-height:1.4em;margin:0 0 8px;font-size:14px;color:#544963;font-style:italic}
      .say{margin:0;padding:12px;border-left:3px solid #213d7a;background:#eef2fb;border-radius:4px;font-size:15px;white-space:pre-line;overflow-wrap:anywhere}
      .chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}.chips:empty{display:none}
      .chips button{font-size:14px;padding:6px 10px;border-radius:20px;background:#f3efff}
      .trip-form{display:flex;gap:6px;margin:12px 0 0}.trip-form input{flex:1;margin:0}
      .trip-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}
      @media(max-width:460px){:host{right:12px;bottom:12px}.panel{max-height:calc(100dvh - 24px)}}
    </style>
    <button type="button" class="orb" aria-expanded="false"><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Open ECHO</button>
    <section class="panel" role="dialog" aria-label="ECHO voice assistant" hidden>
      <header tabindex="0" title="Drag to move, or use arrow keys"><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>ECHO</strong><button type="button" id="compact" aria-label="Minimize" title="Minimize">−</button><button type="button" id="close">Close</button></header>
      <main>
        <div class="tools"><label><span id="lang-label">Language</span> <select id="lang"></select></label><label><input type="checkbox" id="speak"> <span id="sound-label">Read replies</span></label></div>
        <section class="trip" hidden aria-label="IRCTC train search">
          <p class="trip-title"><span class="tag">IRCTC</span><span id="trip-heading">Train search by voice</span></p>
          <ol class="steps" id="steps"></ol>
          <div class="voice"><button type="button" id="talk" class="talk" aria-pressed="false"><span class="dot" aria-hidden="true"></span><span id="talk-label">Start talking</span></button><span id="talk-state" class="talk-state">Microphone off</span></div>
          <p class="heard" id="heard" aria-live="polite"></p>
          <p class="say" id="say" role="status" aria-live="polite"></p>
          <div class="chips" id="chips"></div>
          <form class="trip-form" id="trip-form"><input id="trip-input" type="text" autocomplete="off" maxlength="200" aria-label="Type your answer" placeholder="Or type: Bangalore to Kerala tomorrow"><button type="submit" id="trip-send">Send</button></form>
          <div class="trip-actions"><button type="button" id="trip-search" class="primary">Search trains</button><button type="button" id="trip-reset">Start over</button><button type="button" id="trip-tools" aria-expanded="false">More tools</button></div>
          <p class="foot" id="trip-note">Hands-free: after each answer ECHO listens again. Say “stop” to pause, “change from” to fix a station.</p>
        </section>
        <div class="generic">
        <fieldset class="custom" hidden><legend>Custom commands for this tab</legend>
          <label>Speech locale <input id="custom-locale" type="text" placeholder="fr-FR" maxlength="35"></label>
          <label>Read phrase <input id="custom-read" type="text" placeholder="Lis la page" maxlength="90"></label>
          <label>Find phrase with {label} <input id="custom-find" type="text" placeholder="Trouve {label}" maxlength="90"></label>
          <label>Fill phrase with {label} and {value} <input id="custom-fill" type="text" placeholder="Remplis {label} avec {value}" maxlength="100"></label>
          <button type="button" id="apply-custom">Apply phrases</button></fieldset>
        <form><label id="cmd-label" for="cmd">Your command</label><input id="cmd" type="text" autocomplete="off" maxlength="240" placeholder="Find a button or read this page"><div class="actions"><button type="button" id="mic" class="primary">Speak</button><button type="submit" id="send">Run command</button><button type="button" id="stop">Stop</button></div></form>
        <div class="quick"><button type="button" id="pick">Apply to next field</button><button type="button" id="separate" hidden>Record in ECHO window</button><button type="button" id="desktop">Use desktop dictation</button><button type="button" id="read">Read page</button><button type="button" id="help">Examples</button></div>
        <p class="status" role="status" aria-live="polite"></p>
        <div class="actions approval" hidden><button type="button" id="approve" class="primary">Approve once</button><button type="button" id="cancel">Cancel</button></div>
        <p class="foot" id="privacy">Voice uses your browser’s speech service and may send audio to its provider. Typing works offline.</p>
        </div>
      </main>
      <button id="size" type="button" aria-label="Resize panel" title="Drag to resize, or use arrow keys">◢</button>
    </section>`;

  const $ = (selector) => shadow.querySelector(selector);
  const panel = $('.panel');
  function place(x,y) {
    const rect = host.getBoundingClientRect();
    host.style.left = Math.max(8,Math.min(x,innerWidth-rect.width-8))+'px';
    host.style.top = Math.max(8,Math.min(y,innerHeight-rect.height-8))+'px';
    host.style.right = host.style.bottom = 'auto';
  }
  function fit() {
    if (!host.style.left || panel.hidden) return;
    const rect=host.getBoundingClientRect();
    place(rect.left,rect.top);
  }
  new ResizeObserver(fit).observe(panel);
  window.addEventListener('resize',fit);
  function adjust(rect,dx,dy,resize) {
    if (resize) {
      panel.style.width=Math.max(250,Math.min(rect.width+dx,innerWidth-rect.left-8))+'px';
      panel.style.height=Math.max(145,Math.min(rect.height+dy,innerHeight-rect.top-8))+'px';
      fit();
    } else place(rect.left+dx,rect.top+dy);
  }
  for(const [handle,resize] of [[$('header'),false],[$('#size'),true]]) {
    let drag;
    handle.onpointerdown=e=>{
      if(e.button!==0 || (!resize && e.target.closest('button'))) return;
      const rect=panel.getBoundingClientRect();
      place(rect.left,rect.top);
      drag={rect,x:e.clientX,y:e.clientY,id:e.pointerId};
      handle.setPointerCapture(e.pointerId);
      panel.classList.add('moving');e.preventDefault();
    };
    handle.onpointermove=e=>{
      if(drag?.id===e.pointerId) adjust(drag.rect,e.clientX-drag.x,e.clientY-drag.y,resize);
    };
    handle.onlostpointercapture=()=>{drag=null;panel.classList.remove('moving');};
    handle.onkeydown=e=>{
      const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
      if(!delta || e.target!==handle)return;
      const rect=panel.getBoundingClientRect();place(rect.left,rect.top);
      adjust(rect,...delta,resize);e.preventDefault();
    };
  }
  $('#compact').onclick=e=>{
    const compact=panel.classList.toggle('compact');
    e.currentTarget.textContent=compact?'+':'−';
    e.currentTarget.title=compact?'Expand':'Minimize';
    e.currentTarget.setAttribute('aria-label',e.currentTarget.title);
    fit();
  };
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
  let wisprRequest;
  let finishRecording;
  let pending;
  let revision = 0;
  let previousFocus;
  let opened = false;
  function hi() { return $('#lang').value === 'hi-IN'; }
  function local(en, hindi, kannada = en) { return hi() ? hindi : locale() === 'kn-IN' ? kannada : en; }
  let prompted;
  let selectedInput;
  let placement;
  const inputSelector = 'input:not([type]), input[type=text i], input[type=search i], textarea';
  function rememberInput(el) {
    if (el?.matches?.('input,textarea')) selectedInput = el;
  }
  document.addEventListener('focusin', event => {
    if (opened && event.target !== host) rememberInput(event.target);
  }, true);
  document.addEventListener('pointerdown', event => {
    if (opened && event.target !== host) rememberInput(event.target);
  }, true);
  // Toolbar mouse actions should not blur a live autocomplete editor.
  shadow.addEventListener('mousedown', event => {
    if (event.target.closest('#mic,#approve') && selectedInput === document.activeElement) event.preventDefault();
  });
  function guide(prefix = '') {
    $('#cmd').value = '';
    $('#cmd').focus();
    prompted = fields().find(el => label(el) && !el.value.trim());
    const name = prompted && label(prompted);
    setStatus([prefix, name ? local('What should I enter for ' + name + '?', name + ' में क्या भरूँ?', name + 'ಗೆ ಏನು ನಮೂದಿಸಲಿ?') :
      local('No empty labelled text fields found.', 'कोई खाली टेक्स्ट फ़ील्ड नहीं मिली।', 'ಖಾಲಿ ಪಠ್ಯ ಕ್ಷೇತ್ರ ಕಂಡುಬಂದಿಲ್ಲ.')].filter(Boolean).join('\n'));
  }
  function setStatus(message) {
    $('.status').textContent = message;
    if ($('#speak').checked) speakThen(message);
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
    placement = null;
    wisprRequest?.abort();
    wisprRequest = null;
    finishRecording = null;
    revision++;
    pending = null;
    $('.approval').hidden = true;
    stopListening();
    cancelVoice();
  }
  function open() {
    if (!opened) previousFocus = document.activeElement;
    rememberInput(document.activeElement);
    opened = true;
    $('.panel').hidden = false;
    $('.orb').hidden = true;
    $('.orb').setAttribute('aria-expanded', 'true');
    if (selectedInput && fields().includes(selectedInput)) {
      setStatus('Ready to dictate into ' + (label(selectedInput) || 'the selected text box') + '.');
    } else {
      $('#cmd').focus();
      if (fields().some(el => label(el) && !el.value)) guide();
    }
  }
  function close() {
    stopTalking();
    selectedInput = null;
    prompted = null;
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
    selectedInput = null;
    prompted = null;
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
      el.getAttribute('title') || el.name || el.id).slice(0, 100);
  }
  function fields() {
    return [...document.querySelectorAll(inputSelector)].filter(el =>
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
      names.length && local('Controls: ', 'नियंत्रण: ', 'ನಿಯಂತ್ರಣಗಳು: ') + names.join(' · ')].filter(Boolean).join('\n') || local('No page headings or controls found.', 'कोई शीर्षक या नियंत्रण नहीं मिला।'));
  }
  // Match complete place names, including Indic combining marks. Keep the
  // spoken spelling for review, and group aliases when counting choices.
  const cityGroups = [
    ['New Delhi','Delhi','नई दिल्ली','दिल्ली'], ['Bangalore','Bengaluru','ಬೆಂಗಳೂರು','बेंगलुरु','बैंगलोर'],
    ['Mumbai','मुंबई','ಮುಂಬೈ'], ['Hyderabad','हैदराबाद','ಹೈದರಾಬಾದ್'],
    ['Chennai','चेन्नई','ಚೆನ್ನೈ'], ['Kochi','Cochin','कोच्चि','ಕೊಚ್ಚಿ'],
    ['Mysore','Mysuru','मैसूर','ಮೈಸೂರು'], ['Kolkata','कोलकाता'], ['Pune','पुणे'],
    ...'Jaipur Ahmedabad Lucknow Indore Surat Bhopal Patna Chandigarh Mangalore Thiruvananthapuram Kozhikode Hubballi Nagpur Coimbatore'.split(' ').map(name => [name])
  ];
  const stateNames = ['Karnataka','Kerala','Tamil Nadu','Maharashtra','Gujarat','Rajasthan','कर्नाटक','केरल','ಕರ್ನಾಟಕ','ಕೇರಳ'];
  function mentionsPlace(text, name) {
    return new RegExp('(?:^|[^\\p{L}\\p{M}])' + name + '(?=$|[^\\p{L}\\p{M}])','iu').test(text);
  }
  function cityAnswer(raw) {
    const choices = cityGroups.map(group => group.find(name => mentionsPlace(raw,name))).filter(Boolean);
    const state = stateNames.find(name => mentionsPlace(raw,name));
    const clarify = local('Which one city should I enter? Please say its name.', 'कौन सा एक शहर भरूँ? उसका नाम बताइए।', 'ಯಾವ ಒಂದು ನಗರವನ್ನು ನಮೂದಿಸಲಿ? ಅದರ ಹೆಸರು ಹೇಳಿ.');
    if (choices.length > 1 || /\b(?:or|instead|not|don’t|don't|except)\b|या फिर|ಅಥವಾ/iu.test(raw)) throw Error(clarify);
    if (state && !choices.length) throw Error(local('Which city in ', 'किस शहर का नाम भरूँ — ', 'ಯಾವ ನಗರ — ') + state + '?');
    if (choices.length === 1) return choices[0];
    // Accept an unfamiliar city after a common answer frame, without turning
    // a question or an entire unparsed sentence into a field value.
    const candidate = raw.replace(/^(?:(?:yeah|yes|okay|ok|sure|please|um|uh)[,\s]+)+/i,'')
      .replace(/^(?:(?:you (?:can|could)|please)\s+)?(?:put|enter|use|choose|select|make it)\s+/i,'')
      .replace(/^(?:my (?:departure|destination) city is|i(?:'m| am) (?:leaving|flying) from|i(?:'m| am) going to)\s+/i,'')
      .replace(/[, ]+(?:please|thanks|thank you)$/i,'').trim();
    if (!/^[\p{L}\p{M}]+(?:[ ’'-][\p{L}\p{M}]+){0,2}$/u.test(candidate) ||
        /\b(?:i|you|the|city|it|want|from|please|put|maybe|and|yes|no|okay|know|can|should|thanks)\b/i.test(candidate)) throw Error(clarify);
    return candidate;
  }
  function fieldStep(target, value, picked) {
    if (!clean(value) || clean(value).length > 120 || sensitive.test(value)) {
      throw new Error(local('Use a short, non-sensitive field value.', 'छोटा, गैर-संवेदनशील मान दें।'));
    }
    const original = picked || resolve(fields(), target);
    if (/\b(city|airport|station|origin|destination|from|to)\b|शहर|ನಗರ/iu.test(label(original))) value = cityAnswer(value);
    return {target, original, picked: !!picked, oldValue: original.value, originalLabel: norm(label(original)), value: clean(value)};
  }
  function makePlan(step, message) {
    pending = {step, url: location.href, expires: Date.now() + 60000};
    setStatus(message + '\n' + local('Approve within 60 seconds.', '60 सेकंड के अंदर अनुमति दें।', '60 ಸೆಕೆಂಡುಗಳಲ್ಲಿ ಅನುಮೋದಿಸಿ.'));
    $('.approval').hidden = false;
    if (!step.picked || document.activeElement !== step.original) $('#approve').focus();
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
    if (railMode() && !/^(read page|examples)$/i.test(raw.trim())) {
      tripTurn(raw);
      return;
    }
    if (pending && /^(yes|approve|हाँ|हां|ಹೌದು)[.!?।]?$/iu.test(raw.trim())) { approve(); return; }
    reset();
    let cmd = clean(raw).replace(/[.!?।؟۔]+$/, '');
    const detected = /[ಀ-೿]/u.test(cmd) ? 'kn-IN' : /[ऀ-ॿ]/u.test(cmd) ? 'hi-IN' : null;
    if (detected && ['en-IN','kn-IN','hi-IN'].includes(locale()) && detected !== locale()) {
      languageSelect.value = detected;
      languageChanged();
    }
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
      if (selectedInput) {
        if (!fields().includes(selectedInput)) throw Error('The selected text box is unavailable. Click an editable field, then choose Run command to reuse your transcript.');
        const name = label(selectedInput) || 'Selected text box';
        const step = fieldStep(name, cmd, selectedInput);
        makePlan(step, name + ' → ' + step.value);
        return;
      }
      if (prompted && fields().includes(prompted) && !prompted.value) {
        const step = fieldStep(label(prompted), cmd);
        makePlan(step, label(prompted) + ' → ' + step.value + '\n' + local('Say yes to enter it.', 'भरने के लिए हाँ कहें।', 'ನಮೂದಿಸಲು ಹೌದು ಎಂದು ಹೇಳಿ.'));
        return;
      }
      setStatus('Transcript ready. Review Your command, then choose Apply to next field.');
    } catch (error) { setStatus(error.message); }
  }
  function fillField(el, text) {
    el.focus();
    const prototype = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(el, text);
    el.dispatchEvent(new InputEvent('input', {bubbles:true, composed:true, inputType:'insertText', data:text}));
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
      if (step.picked && !fields().includes(step.original)) throw Error('The selected text box closed. Reopen it, then choose Run command to reuse your transcript.');
      const el = step.picked ? step.original : resolve(fields(), step.target);
      if (norm(label(el)) !== step.originalLabel) {
        throw new Error(local('The target changed. Review a fresh plan.', 'लक्ष्य बदल गया। नई योजना की समीक्षा करें।'));
      }
      if (step.picked && el.value !== step.oldValue) throw Error('The selected field changed. Review the command again.');
      if (!step.picked && el === prompted && el.value) {
        guide(local('This field already has a value.', 'यह फ़ील्ड पहले ही भर गई है।', 'ಈ ಕ್ಷೇತ್ರದಲ್ಲಿ ಈಗಾಗಲೇ ಮೌಲ್ಯವಿದೆ.'));
        return;
      }
      fillField(el, step.value);
      await wait(50);
      if (current !== revision) return;
      const fresh = step.picked ? step.original : resolve(fields(), step.target);
      if (!fresh.isConnected || location.href !== plan.url || fresh.value !== step.value) {
        throw new Error(local('The input did not keep the requested value.', 'फ़ील्ड में मान की पुष्टि नहीं हुई।'));
      }
      selectedInput = null;
      if (fresh.matches('[role=combobox],[aria-autocomplete],[aria-controls]') || fresh.closest('p-autocomplete,[role=combobox]')) {
        prompted = null;
        setStatus(label(fresh) + ' = ' + fresh.value + '\n' + local('Choose the matching suggestion on the website.', 'वेबसाइट पर सही सुझाव चुनें।', 'ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಸರಿಯಾದ ಸಲಹೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.'));
      } else if (step.picked) {
        prompted = null;
        setStatus(step.target + ' = ' + fresh.value);
      } else guide(local('Entered ', 'दर्ज किया: ', 'ನಮೂದಿಸಲಾಗಿದೆ: ') + label(fresh) + ' = ' + fresh.value);
    } catch (error) {
      if (current === revision) setStatus(error.message);
    }
  }
  function listen() {
    if (recognition) { stopListening(); return; }
    stopListening();
    cancelVoice();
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
      stopListening();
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
    host.lang = locale();
    if (document.querySelector('meta[name="echo-practice"]')) {
      document.querySelectorAll('[data-en][data-hi][data-kn]').forEach(el => {
        el.textContent = local(el.dataset.en, el.dataset.hi, el.dataset.kn);
      });
      document.documentElement.lang = locale();
      document.title = document.querySelector('h1').textContent;
    }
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
    globalThis.echoRail?.setLanguage(locale());
    for (const [id, english, hindi] of [
      ['trip-heading', 'Train search by voice', 'आवाज़ से ट्रेन खोज'], ['trip-send', 'Send', 'भेजें'],
      ['trip-search', 'Search trains', 'ट्रेन खोजें'], ['trip-reset', 'Start over', 'फिर से शुरू'], ['trip-tools', 'More tools', 'अन्य टूल'],
      ['trip-note', 'Hands-free: after each answer ECHO listens again. Say “stop” to pause, “change from” to fix a station.',
        'हैंड्स-फ़्री: हर जवाब के बाद ECHO फिर सुनता है। रोकने के लिए “रुको” कहें।']
    ]) $('#' + id).textContent = local(english, hindi);
    $('#trip-input').placeholder = local('Or type: Bangalore to Kerala tomorrow', 'या लिखें: बेंगलुरु से केरल कल');
    if (railMode()) { talkUI(); renderTrip({say: talk.greeted ? globalThis.echoRail.prompt() : globalThis.echoRail.greeting(), choices: globalThis.echoRail.choices()}); }
    setStatus(local('Ready for a command.', 'आदेश के लिए तैयार।'));
  }

  // ───────────── IRCTC voice conversation ─────────────
  // One button starts a hands-free loop: ECHO speaks a question, listens, fills the
  // form through rail.js, then speaks the next question until the search is done.
  const talk = {on: false, rec: null, misses: 0, busy: false, greeted: false, engine: 'local', request: null, tools: false};
  function railMode() { return !!globalThis.echoRail?.active(); }
  function showMode() {
    const rail = railMode();
    $('.trip').hidden = !rail;
    $('.generic').hidden = rail && !talk.tools;
    panel.classList.toggle('railmode', rail);
    $('#trip-tools').setAttribute('aria-expanded', String(talk.tools));
    if (rail) {
      globalThis.echoRail.dismissWelcome();
      if (!$('#say').textContent) renderTrip({say: globalThis.echoRail.greeting()});
      else renderSteps();
    } else if (talk.on) stopTalking();
  }
  function renderSteps() {
    const steps = $('#steps');
    steps.replaceChildren(...globalThis.echoRail.snapshot().map(step => {
      const li = document.createElement('li');
      li.className = (step.done ? 'done' : '') + (step.current ? ' current' : '');
      if (step.current) li.setAttribute('aria-current', 'step');
      const mark = document.createElement('i');
      const name = document.createElement('b');
      const value = document.createElement('span');
      name.textContent = step.label;
      value.className = 'v';
      value.textContent = step.value || (step.done ? step.page : '');
      li.append(mark, name, value);
      return li;
    }));
  }
  function renderTrip(reply) {
    renderSteps();
    if (reply?.say) $('#say').textContent = reply.say;
    const chips = $('#chips');
    chips.replaceChildren(...(reply?.choices || []).map((choice, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = (i + 1) + '. ' + choice.name + ' (' + choice.code + ')';
      button.onclick = () => tripTurn(choice.code);
      return button;
    }));
  }
  function talkUI(stateName) {
    const labels = {
      off: [local('Start talking', 'बोलना शुरू करें'), local('Microphone off', 'माइक बंद')],
      speaking: [local('Stop', 'रोकें'), local('ECHO is speaking…', 'ECHO बोल रहा है…')],
      listening: [local('Stop', 'रोकें'), local('Listening — speak now', 'सुन रहा हूँ — बोलिए')],
      thinking: [local('Stop', 'रोकें'), local('Filling the form…', 'फ़ॉर्म भर रहा हूँ…')],
    }[stateName || (talk.on ? 'thinking' : 'off')];
    $('#talk-label').textContent = labels[0];
    $('#talk-state').textContent = labels[1];
    $('#talk-state').className = 'talk-state' + (stateName === 'listening' ? ' listening' : '');
    $('#talk').setAttribute('aria-pressed', String(talk.on));
  }
  function pickVoice() {
    const voices = window.speechSynthesis?.getVoices() || [];
    const code = locale().toLowerCase();
    return voices.find(v => v.lang.toLowerCase() === code) || voices.find(v => v.lang.toLowerCase().startsWith(code.split('-')[0]));
  }
  // Speak, then continue. A timer covers browsers that never fire onend.
  let voiceGeneration = 0;
  let playingVoice;
  function cancelVoice() {
    voiceGeneration++;
    playingVoice?.pause();
    playingVoice = null;
    window.speechSynthesis?.cancel();
  }
  async function speakThen(text, next) {
    cancelVoice();
    const generation = voiceGeneration;
    if (!$('#speak').checked || !text) { next?.(); return; }
    const language = locale().split('-')[0];
    if (['en','hi'].includes(language) && globalThis.chrome?.runtime?.id && text.length <= 700) {
      if (talk.on) talkUI('speaking');
      try {
        const result = await chrome.runtime.sendMessage({type:'echo-speak',language,text});
        if (generation !== voiceGeneration) return;
        if (result?.audio) {
          const audio = new Audio('data:audio/wav;base64,' + result.audio);
          playingVoice = audio;
          audio.onended = () => { if (generation === voiceGeneration) { playingVoice=null; next?.(); } };
          await audio.play();
          return;
        }
      } catch { /* Use the installed device voice if local playback is unavailable. */ }
    }
    if (generation !== voiceGeneration) return;
    if (!window.speechSynthesis) { next?.(); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale();
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = 1.02;
    let finished = false, timer;
    const done = () => { if (finished) return; finished = true; clearTimeout(timer); if (generation === voiceGeneration) next?.(); };
    // Safety net for browsers that never fire onend. Never listen while ECHO is still talking,
    // or the microphone would pick up its own voice.
    const started = Date.now();
    const check = () => {
      if (speechSynthesis.speaking && Date.now() - started < 60000) timer = setTimeout(check, 300);
      else done();
    };
    timer = setTimeout(check, Math.max(3000, text.length * 75));
    utterance.onend = done;
    utterance.onerror = done;
    if (talk.on) talkUI('speaking');
    speechSynthesis.speak(utterance);
  }
  function stopTalking(message) {
    talk.on = false;
    talk.misses = 0;
    if (talk.rec) { const r = talk.rec; talk.rec = null; r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch {} }
    talk.request?.abort();
    talk.request = null;
    cancelVoice();
    if ($('#talk')) talkUI('off');
    if (message) $('#say').textContent = message;
  }
  function startTalking() {
    stopListening();
    talk.on = true;
    talk.misses = 0;
    const text = talk.greeted ? globalThis.echoRail.prompt() : globalThis.echoRail.greeting();
    talk.greeted = true;
    renderTrip({say: text, choices: globalThis.echoRail.choices()});
    speakThen(text, listenTurn);
  }
  function listenTurn() {
    if (!talk.on) return;
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (talk.engine === 'local' || !Speech) {
      if (typeof dictateLocally === 'function' && talk.engine === 'local') { localTurn(); return; }
      stopTalking(local('Voice input is not available in this browser. Type your answer below instead.', 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। नीचे लिखकर जवाब दें।'));
      return;
    }
    const rec = new Speech();
    rec.lang = locale();
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    talk.rec = rec;
    let heard = '';
    rec.onresult = event => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) heard += event.results[i][0].transcript;
        else interim += event.results[i][0].transcript;
      }
      $('#heard').textContent = '“' + (heard || interim).trim() + '”';
    };
    rec.onerror = event => {
      if (talk.rec !== rec) return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        talk.rec = null;
        stopTalking(local('Microphone access is blocked for irctc.co.in. Click the lock icon in the address bar, allow the microphone, then press Start talking.',
          'irctc.co.in के लिए माइक की अनुमति बंद है। पता-बार में ताले पर क्लिक करके माइक की अनुमति दें, फिर बोलना शुरू करें दबाएँ।'));
      } else if (event.error === 'network' && typeof dictateLocally === 'function') {
        talk.engine = 'local';
      } else if (event.error === 'network') {
        talk.rec = null;
        stopTalking(local('The browser speech service needs an internet connection. Type your answer below instead.', 'ब्राउज़र की स्पीच सेवा को इंटरनेट चाहिए। नीचे लिखकर जवाब दें।'));
      }
    };
    rec.onend = () => {
      if (talk.rec !== rec) return;
      talk.rec = null;
      if (!talk.on) return;
      if (heard.trim()) { tripTurn(heard.trim()); return; }
      if (talk.engine === 'local') { listenTurn(); return; }
      if (++talk.misses < 4) { listenTurn(); return; }
      stopTalking(local('I did not hear anything, so I paused. Press Start talking when you are ready.', 'कुछ सुनाई नहीं दिया, इसलिए रुक गया। तैयार हों तो बोलना शुरू करें दबाएँ।'));
    };
    talkUI('listening');
    try { rec.start(); } catch { talk.rec = null; setTimeout(listenTurn, 300); }
  }
  // Capture a single IRCTC reply and send it to the local Compose speech service.
  async function localTurn() {
    const request = new AbortController();
    talk.request = request;
    talkUI('listening');
    try {
      const result = await dictateLocally(request.signal, () => {}, locale(), {auto: true});
      if (talk.request !== request || !talk.on) return;
      talk.request = null;
      $('#heard').textContent = '“' + result.text.trim() + '”';
      tripTurn(result.text.trim());
    } catch (error) {
      if (talk.request !== request || !talk.on) return;
      talk.request = null;
      if (/No speech|No microphone signal/i.test(error.message) && ++talk.misses < 4) { listenTurn(); return; }
      stopTalking(error.message);
    }
  }
  async function tripTurn(text) {
    if (!text?.trim() || talk.busy) return;
    talk.busy = true;
    $('#heard').textContent = '“' + text.trim() + '”';
    $('#chips').replaceChildren();
    if (talk.on) talkUI('thinking');
    let reply;
    try { reply = await globalThis.echoRail.handle(text); } finally { talk.busy = false; }
    if (!reply) return;
    talk.misses = reply.missed ? talk.misses + 1 : 0;
    renderTrip(reply);
    if (reply.stop) { stopTalking(); return; }
    speakThen(reply.say, () => {
      if (reply.finished) stopTalking();
      else if (talk.on) listenTurn();
    });
  }
  $('#talk').addEventListener('click', () => { if (talk.on) stopTalking(local('Paused. Press Start talking to continue.', 'रोक दिया। जारी रखने के लिए बोलना शुरू करें दबाएँ।')); else startTalking(); });
  $('#trip-form').addEventListener('submit', event => {
    event.preventDefault();
    const text = $('#trip-input').value;
    $('#trip-input').value = '';
    tripTurn(text);
  });
  $('#trip-search').addEventListener('click', () => tripTurn('search trains'));
  $('#trip-reset').addEventListener('click', () => {
    stopTalking();
    globalThis.echoRail.reset();
    talk.greeted = false;
    $('#heard').textContent = '';
    renderTrip({say: globalThis.echoRail.greeting()});
  });
  $('#trip-tools').addEventListener('click', () => { talk.tools = !talk.tools; showMode(); });
  $('.orb').addEventListener('click', open);
  $('#pick').addEventListener('click', () => {
    const text = clean($('#cmd').value).replace(/[.!?।]+$/, '');
    reset();
    if (!text) { setStatus('Speak or type the value first.'); return; }
    placement = {text, url:location.href, expires:Date.now()+60000};
    setStatus('Click the editable website field to apply “' + text + '”. Press Escape to cancel.');
  });
  $('#cmd').addEventListener('input', () => { placement = null; });
  document.addEventListener('click', event => {
    if (!placement || !event.isTrusted || event.composedPath().includes(host)) return;
    const plan = placement;
    if (location.href !== plan.url || Date.now() > plan.expires) {
      placement = null;
      setStatus('Field selection expired. Choose Apply to next field again.');
      return;
    }
    const target = event.composedPath().find(el => el?.matches?.(inputSelector)) || event.target.closest?.('label')?.control;
    if (!target || !fields().includes(target)) {
      setStatus('Click inside the editable text box. Your transcript is ready.');
      return;
    }
    placement = null;
    try {
      const step = fieldStep(label(target) || 'Selected field', plan.text, target);
      pending = {...plan, step};
      approve();
    } catch (error) { setStatus(error.message); }
  }, true);
  if (globalThis.chrome?.runtime?.id) {
    $('#separate').hidden = false;
    $('#separate').onclick = async () => {
      reset();
      try {
        const response = await chrome.runtime.sendMessage({type:'echo-open-recorder',language:locale()});
        if (!response?.ok) throw Error('Could not open the recording window.');
      } catch (err) { setStatus(err.message); }
    };
    chrome.runtime.onMessage.addListener((message, sender, reply) => {
      if (sender.id !== chrome.runtime.id || message?.type !== 'echo-transcript' || !opened) return;
      reset();
      $('#cmd').value = message.text;
      if (railMode()) { tripTurn(message.text); reply({ok:true}); return; }
      setStatus('Heard: ' + message.text + ' Review the text, then choose Apply to next field.');
      reply({ok:true});
    });
  }
  $('#desktop').addEventListener('click', () => {
    stopListening();
    cancelVoice();
    $('#cmd').focus();
    $('#cmd').select();
    $('.status').textContent = local(
      'Hold your Wispr Flow shortcut (Windows default: Ctrl + Win), speak, then release. Or use Windows + H. Review the text and press Enter.',
      'Wispr Flow का शॉर्टकट दबाकर बोलें और छोड़ें, या Windows + H दबाएँ। लिखे हुए शब्द जाँचें और Enter दबाएँ।',
      'Wispr Flow ಶಾರ್ಟ್‌ಕಟ್ ಒತ್ತಿ ಮಾತನಾಡಿ, ನಂತರ ಬಿಡಿ. ಅಥವಾ Windows + H ಒತ್ತಿ. ಪಠ್ಯ ಪರಿಶೀಲಿಸಿ Enter ಒತ್ತಿ.');
  });
  $('#close').addEventListener('click', close);
  $('form').addEventListener('submit', event => { event.preventDefault(); run($('#cmd').value); });
  $('#read').addEventListener('click', () => run('read page'));
  $('#help').addEventListener('click', () => { reset(); examples(); });
  $('#mic').addEventListener('click', async () => {
    if (typeof dictateLocally !== 'function') { listen(); return; }
    if (wisprRequest) { finishRecording?.(); return; }
    const request = new AbortController();
    wisprRequest = request;
    cancelVoice();
    $('.status').textContent = 'Allow microphone access to record your answer.';
    try {
      const result = await dictateLocally(request.signal, stop => {
        finishRecording = stop;
        $('#mic').textContent = stop ? 'Finish dictation' : 'Transcribing…';
        $('.status').textContent = stop ? 'Listening. Speak now, then select Finish dictation.' : 'Transcribing on your computer…';
      }, locale());
      request.signal.throwIfAborted();
      $('#cmd').value = result.text;
      const code = result.detected_language + '-IN';
      if (!pending && locales.has(code) && locale() !== code) {
        languageSelect.value = code;
        languageChanged();
      }
      run(result.text);
    } catch (error) {
      if (!request.signal.aborted) setStatus(error.name === 'NotAllowedError' ? 'Microphone access was denied. Allow microphone access for this tab in the browser’s site settings, then try Speak again.' : error.message);
    } finally {
      if (wisprRequest === request) { wisprRequest = null; finishRecording = null; }
      if (!wisprRequest) $('#mic').textContent = 'Speak';
    }
  });
  $('#lang').addEventListener('change', () => { languageChanged(); guide(); });
  $('#apply-custom').addEventListener('click', applyCustom);
  $('#stop').addEventListener('click', cancel);
  $('#cancel').addEventListener('click', cancel);
  $('#approve').addEventListener('click', approve);
  $('#speak').addEventListener('change', () => {
    if (!$('#speak').checked) cancelVoice();
  });
  window.addEventListener('keydown', event => {
    // Only a real key press closes ECHO; the IRCTC adapter sends synthetic Escapes to close lists.
    if (opened && event.key === 'Escape' && event.isTrusted) { cancel(); close(); }
  },true);
  window.addEventListener('pagehide', reset);
  globalThis.__echoOpenAssistant = open;
  globalThis.echoRail?.whenReady(() => { open(); showMode(); });
  // IRCTC is a single-page app: keep the view in step with the route.
  if (globalThis.echoRail) setInterval(() => { if (opened) showMode(); }, 1500);
  $('#speak').checked = true;
  languageChanged();
  const start = document.querySelector('meta[name="echo-practice"]') && document.getElementById('start-echo');
  if (start) { start.addEventListener('click', open); } else open();
})();
