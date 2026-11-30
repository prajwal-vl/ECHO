(() => {
  const shown = el => el && el.getClientRects().length && !el.disabled;
  const first = selector => [...document.querySelectorAll(selector)].find(shown);
  function scan() {
    const station = (id, hint) => first('#'+id+' input,input#'+id+',input[placeholder="'+hint+'" i],input[aria-label^="'+hint+' station" i]');
    return {from:station('origin','From'), to:station('destination','To'),
      date:first('#jDate input,input#jDate,input[type=date],p-calendar input'),
      time:first('input[type=time]')};
  }
  const questions = {from:'Which station are you leaving from?',to:'Which station are you going to?',
    date:'What is your journey date? You can say tomorrow.',time:'What departure time? Say the time with AM or PM.'};
  const done = new Map();
  const next = () => Object.entries(scan()).find(([key,el]) => el && (!done.has(key) || el.value !== done.get(key)));
  const prompt = () => questions[next()?.[0]] || 'Journey details filled. Review your search on IRCTC.';
  const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
  function enter(el,value) {
    if (el.readOnly) throw Error('This field uses a picker. Please choose the value in the open calendar.');
    el.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);
    el.dispatchEvent(new InputEvent('input',{bubbles:true,data:value,inputType:'insertText'}));
  }
  async function station(el,speech) {
    const query = /\b(majestic|ksr bengaluru|sbc)\b/i.test(speech) ? 'SBC' :
      /\bmys(ore|uru)\b/i.test(speech) ? 'MYS' : speech.replace(/^(?:from|to|please enter|you can put)\s+/i,'');
    enter(el,query);
    const wrapper = el.closest('p-autocomplete,[role=combobox]') || el.parentElement;
    for (let i=0;i<24;i++) {
      await delay(150);
      const list = document.getElementById(el.getAttribute('aria-controls') || el.getAttribute('aria-owns')) || wrapper;
      const options = [...list.querySelectorAll('[role=option],li.ui-autocomplete-list-item,li.p-autocomplete-item')].filter(shown);
      const words = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
      const hits = options.filter(option => words(query).every(word => words(option.textContent).includes(word)));
      if (hits.length === 1) {
        const name = hits[0].textContent.trim();
        hits[0].click();
        await delay(150);
        if (el.value.trim().toLowerCase() === query.toLowerCase() && shown(hits[0])) continue;
        if (!el.value.trim()) throw Error('IRCTC cleared the station. Please repeat it.');
        return name;
      }
      if (hits.length > 1) throw Error('Which station? Say its code. '+hits.slice(0,3).map(o=>o.textContent.trim()).join(', '));
    }
    throw Error('I could not confirm a matching station in the dropdown. Please say the station code.');
  }
  function journeyDate(s) {
    const now = new Date();
    let d;
    if (/^(today|tomorrow|day after tomorrow)$/i.test(s)) {
      d = new Date(now.getFullYear(),now.getMonth(),now.getDate()+({today:0,tomorrow:1,'day after tomorrow':2})[s.toLowerCase()]);
    } else {
      const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
      if (m) {
        d = new Date(+m[3],+m[2]-1,+m[1]);
        if (d.getMonth() !== +m[2]-1 || d.getDate() !== +m[1]) throw Error('Please repeat the journey date.');
      } else if (/[a-z]{3,}/i.test(s) && /\d{4}/.test(s)) d=new Date(s);
    }
    if (!d || isNaN(d)) throw Error('Say tomorrow, or a date such as 12 December 2026.');
    return [String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getFullYear())];
  }
  let busy=false;
  globalThis.echoRail = {active:()=>Boolean(scan().from && scan().to), prompt,
    whenReady(callback) {
      const check=()=>{if (!this.active()) return; observer.disconnect();callback();};
      const observer=new MutationObserver(check);
      observer.observe(document.body,{childList:true,subtree:true});
      queueMicrotask(check);
    },
    async answer(raw,status) {
      if (busy) return;
      const field=next();
      if (!field) {status(prompt());return;}
      const [key,el]=field;
      const speech=raw.trim().replace(/[.!?]+$/,'');
      busy=true;
      try {
        let value;
        if (key==='from' || key==='to') value=await station(el,speech);
        else {
          if (key==='date') {
            const parts=journeyDate(speech);
            value=el.type==='date'?parts.reverse().join('-'):parts.join('/');
          } else {
            const m=speech.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
            if (!m || +m[1]<1 || +m[1]>12 || +(m[2]||0)>59) throw Error('Say a time such as 9:30 AM.');
            value=String(+m[1]%12+(/pm/i.test(m[3])?12:0)).padStart(2,'0')+':'+(m[2]||'00');
          }
          enter(el,value); el.dispatchEvent(new Event('change',{bubbles:true})); el.blur(); await delay(100);
          if(el.value!==value) throw Error('The form did not retain the value. Please repeat it.');
        }
        done.set(key,el.value);status(value+'. '+prompt());
      } catch(error){status(error.message);} finally{busy=false;}
    }};
})();
