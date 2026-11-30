const params = new URLSearchParams(location.search);
const button = document.querySelector('#record');
const statusLine = document.querySelector('#status');
const controller = new AbortController();
window.addEventListener('pagehide', () => controller.abort());
let finish;
button.onclick = async () => {
  if (finish) { finish(); return; }
  button.disabled = true;
  try {
    const result = await dictateLocally(controller.signal, stop => {
      finish = stop;
      button.disabled = !stop;
      button.textContent = stop ? 'Finish recording' : 'Transcribing…';
      statusLine.textContent = stop ? 'Listening…' : 'Processing on your computer…';
    }, params.get('lang') || 'en-IN');
    statusLine.textContent = result.text;
    const reply = await chrome.tabs.sendMessage(Number(params.get('tab')), {type:'echo-transcript', text:result.text},
      {documentId:params.get('doc')});
    if (!reply?.ok) throw Error('The original assistant is closed. Copy your transcript before closing this window.');
    window.close();
  } catch (err) {
    statusLine.textContent += ' ' + err.message;
    button.textContent = 'Record again';
    button.disabled = false;
    finish = null;
  }
};
