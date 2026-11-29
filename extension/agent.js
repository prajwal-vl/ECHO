(() => {
  'use strict';

  // Content scripts run in an isolated world. Both builds share this exact file.
  const embedded = !!document.currentScript;
  const railSandbox = embedded && document.currentScript.dataset.echoSandbox === 'rail';
  if (document.getElementById('echo-accessibility-assistant')) {
    window.dispatchEvent(new Event('echo:open'));
    return;
  }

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
        <div class="tools"><label><span id="lang-label">Language</span> <select id="lang"><option value="en-IN">English</option><option value="hi-IN">हिन्दी</option></select></label><label><input type="checkbox" id="speak"> <span id="sound-label">Read replies</span></label></div>
        <form><label id="cmd-label" for="cmd">Your command</label><input id="cmd" type="text" autocomplete="off" maxlength="240" placeholder="Find a button or read this page"><div class="actions"><button type="button" id="mic" class="primary">Speak</button><button type="submit" id="send">Run command</button><button type="button" id="stop">Stop</button></div></form>
        <div class="quick"><button type="button" id="read">Read page</button><button type="button" id="help">Examples</button></div>
        <p class="status" role="status" aria-live="polite"></p>
        <div class="actions approval" hidden><button type="button" id="approve" class="primary">Approve once</button><button type="button" id="cancel">Cancel</button></div>
        <p class="foot" id="privacy">Voice uses your browser’s speech service and may send audio to its provider. Typing works offline.</p>
      </main>
    </section>`;

  const $ = (selector) => shadow.querySelector(selector);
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
      utterance.lang = $('#lang').value;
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
    return {operation: 'fill', target, original: resolve(fields(), target), value: clean(value)};
  }
  const cities = {दिल्ली: 'Delhi', जयपुर: 'Jaipur', मुंबई: 'Mumbai', पुणे: 'Pune', बेंगलुरु: 'Bengaluru', चेन्नई: 'Chennai'};
  function city(name) { return cities[clean(name)] || clean(name); }
  function makePlan(steps, message) {
    pending = {steps, url: location.href, expires: Date.now() + 60000};
    setStatus(message + '\n' + local('Approve this plan once within 60 seconds.', '60 सेकंड के अंदर इस योजना को एक बार अनुमति दें।'));
    $('.approval').hidden = false;
    $('#approve').focus();
  }
  function examples() {
    const commands = hi() ? ['पेज पढ़ो', 'ढूँढो From', 'From में Delhi भरो'] : ['Read page', 'Find Search trains', 'Fill From with Delhi'];
    if (railSandbox) commands.push(local('Search trains from Delhi to Jaipur', 'दिल्ली से जयपुर तक ट्रेन खोजो'));
    setStatus(commands.join('\n'));
  }
  function run(raw) {
    reset();
    const cmd = clean(raw).replace(/[.!?।]+$/, '');
    if (!cmd) { examples(); return; }
    try {
      if (/^(stop|cancel|रुको|रोकें|रोक दो)$/i.test(cmd)) { cancel(); return; }
      if (/^(help|examples|मदद)$/i.test(cmd)) { examples(); return; }
      if (/^(read( (this|the))?( page)?|पेज पढ़ो|पेज पढ़ें|पृष्ठ पढ़ें|यह पेज पढ़ो)$/i.test(cmd)) { readPage(); return; }
      const find = cmd.match(/^(?:find|focus|locate|ढूँढो|खोजें)\s+(.+)$/i);
      if (find && !(railSandbox && /^find(?: for)? trains? from /i.test(cmd))) {
        const el = resolve(controls(), find[1]);
        el.focus({preventScroll: true});
        el.scrollIntoView({block:'center', behavior:'instant'});
        setStatus(local('Located ', 'मिला: ') + label(el));
        return;
      }
      const fill = cmd.match(/^(?:fill|set)\s+(.+?)\s+(?:with|to)\s+(.+)$/i) || cmd.match(/^(.+?)\s+में\s+(.+?)\s+(?:भरो|भरें)$/);
      if (fill) {
        const step = fieldStep(fill[1], fill[2]);
        makePlan([step], local('Enter ', 'दर्ज करें: ') + '“' + step.value + '” → ' + label(step.original));
        return;
      }
      const route = cmd.match(/^(?:search|find|show)(?: for)? trains? from (.+?) to (.+)$/i) ||
        cmd.match(/^(.+?)\s+से\s+(.+?)\s+(?:तक\s+)?(?:की\s+)?ट्रेन(?:ें)?\s+(?:खोजो|खोजें|दिखाओ)$/);
      if (route && railSandbox) {
        const from = fieldStep(['From','Origin','Departure','Departure station'], city(route[1]));
        const to = fieldStep(['To','Destination','Arrival','Arrival station'], city(route[2]));
        const search = {operation:'search', target:'Search trains', original:resolve(controls(), 'Search trains')};
        makePlan([from,to,search], local('Fill the route and search the demo timetable.', 'मार्ग भरें और डेमो समय सारणी में खोजें।') + '\n' + from.value + ' → ' + to.value);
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
  const resultsSelector = '[role="status"][aria-label*="result" i],[role="region"][aria-label*="result" i]';
  function evidence() {
    return [...document.querySelectorAll(resultsSelector)].filter(visible)
      .map(el => clean(el.textContent)).filter(Boolean).join(' · ').slice(0, 500);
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
    let recovered = false;
    const verified = [];
    try {
      for (const step of plan.steps) {
        if (current !== revision) return;
        if (location.href !== plan.url) throw new Error(local('The page changed. Repeat the command.', 'पेज बदल गया। आदेश दोहराएँ।'));
        const el = resolve(step.operation === 'fill' ? fields() : controls(), step.target);
        if (el !== step.original && norm(label(el)) !== norm(label(step.original)) && step.original.isConnected) {
          throw new Error(local('The target changed. Review a fresh plan.', 'लक्ष्य बदल गया। नई योजना की समीक्षा करें।'));
        }
        if (el !== step.original) recovered = true;
        if (step.operation === 'fill') {
          fillField(el, step.value);
          await wait(50);
          if (current !== revision) return;
          const fresh = resolve(fields(),step.target);
          if (fresh.value !== step.value) throw new Error(local('The input did not keep the requested value.', 'फ़ील्ड में मान की पुष्टि नहीं हुई।'));
          verified.push(label(fresh) + ' = ' + fresh.value);
        } else {
          if (!railSandbox || !el.matches('button,input[type=submit]')) throw new Error(local('Search is available in the rail demo.', 'खोज रेल डेमो में उपलब्ध है।'));
          const before = evidence();
          el.click();
          let after = evidence();
          for (let count = 0; count < 15 && (!after || after === before); count++) {
            await wait(100);
            if (current !== revision) return;
            after = evidence();
          }
          if (!after || after === before) throw new Error(local('Search was sent. I could not verify a change in the results.', 'खोज भेजी गई। परिणाम में बदलाव की पुष्टि नहीं हुई।'));
          verified.push(after.slice(0, 190));
        }
      }
      setStatus((recovered ? local('Recovered the moved control by its label.\n', 'बदले हुए नियंत्रण को नाम से फिर खोजा।\n') : '') +
        local('Verified on the page:\n', 'पेज पर पुष्टि हुई:\n') + verified.join('\n'));
    } catch (error) {
      if (current === revision) setStatus((verified.length ? local('Completed: ', 'पूरा हुआ: ') + verified.join(' · ') + '\n' : '') + error.message);
    }
  }
  function listen() {
    if (recognition) { stopListening(); return; }
    reset();
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      setStatus(local('Speech input is unavailable in this browser. Type a command below Language.', 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। अपना आदेश लिखें।'));
      $('#cmd').focus();
      return;
    }
    const active = new Speech();
    active.lang = $('#lang').value;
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
    host.lang = $('#lang').value;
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
  $('#lang').addEventListener('change', languageChanged);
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
  window.addEventListener('echo:open', open);
  if (embedded) {
    window.addEventListener('echo:suggest', event => {
      if (typeof event.detail !== 'string') return;
      open();
      $('#cmd').value = event.detail.slice(0, 240);
      run($('#cmd').value);
    });
  }
  languageChanged();
  if (!embedded) open();
})();
