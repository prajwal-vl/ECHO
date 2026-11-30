// An action click grants temporary access to the current tab only.
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await chrome.scripting.executeScript({target: {tabId: tab.id}, files: ['local-speech.js','rail.js','agent.js']});
    await chrome.action.setBadgeText({tabId: tab.id, text: ''});
  } catch {
    await chrome.action.setBadgeText({tabId: tab.id, text: '!'});
    await chrome.action.setTitle({tabId: tab.id, title: 'ECHO needs a regular website. Browser settings, stores and protected pages restrict extensions.'});
  }
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id === chrome.runtime.id && sender.tab && message?.type === 'echo-speak') {
    async function generate() {
      const response = await fetch('http://127.0.0.1:3000/api/speak', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({language:message.language, text:message.text}),
        signal: AbortSignal.timeout(25000)
      });
      if (!response.ok) throw Error('Speech unavailable');
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
      return {audio:btoa(binary)};
    }
    generate().then(reply, () => reply({error:true}));
    return true;
  }
  if (sender.id === chrome.runtime.id && sender.tab && message?.type === 'echo-open-recorder') {
    const query = new URLSearchParams({tab:sender.tab.id,doc:sender.documentId,lang:message.language});
    chrome.windows.create({type:'popup',width:430,height:340,url:chrome.runtime.getURL('record.html?'+query)})
      .then(() => reply({ok:true}), () => reply({ok:false}));
    return true;
  }
  if (sender.id !== chrome.runtime.id || !sender.tab || message?.type !== 'echo-transcribe') return;
  async function transcribe() {
    if (typeof message.audio !== 'string' || message.audio.length > 1500000) throw Error('Recording is too large.');
    const bytes = Uint8Array.from(atob(message.audio), char => char.charCodeAt(0));
    const body = new FormData();
    body.append('file', new Blob([bytes], {type:'audio/wav'}), 'speech.wav');
    body.append('language', message.language);
    body.append('response_format', 'json');
    const response = await fetch('http://127.0.0.1:3000/api/local-speech', {method:'POST',body,signal:AbortSignal.timeout(60000)});
    if (!response.ok) throw Error('Local Whisper returned HTTP ' + response.status + '.');
    return response.json();
  }
  transcribe().then(reply, error => reply({error:error.message + ' Check that ECHO and speech are running in Docker.'}));
  return true;
});
