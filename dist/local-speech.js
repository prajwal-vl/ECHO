// Capture one short utterance and send mono PCM WAV to the local Whisper server.
// With options.auto the recording ends by itself after a pause in speech.
async function dictateLocally(signal, recording, language, options = {}) {
  if (!navigator.mediaDevices?.getUserMedia) throw Error('Open localhost in a browser with microphone access.');
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true}
  });
  const release = () => stream.getTracks().forEach(track => track.stop());
  try {
    signal.throwIfAborted();
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    const stop = () => { if (recorder.state !== 'inactive') recorder.stop(); };
    const finished = new Promise((resolve, reject) => {
      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.onstop = resolve;
      recorder.onerror = e => reject(e.error);
    });
    recorder.start();
    signal.addEventListener('abort', stop, {once:true});
    const timer = setTimeout(stop, 30000);
    let monitor, meter;
    if (options.auto) {
      meter = new AudioContext();
      const analyser = meter.createAnalyser();
      analyser.fftSize = 1024;
      meter.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const began = performance.now();
      let heard = false, lastLoud = began;
      monitor = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const level = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
        const now = performance.now();
        if (level > 0.025) { heard = true; lastLoud = now; }
        if ((heard && now - lastLoud > 1300) || (!heard && now - began > 8000)) stop();
      }, 100);
    }
    try { recording(stop); await finished; }
    finally { clearTimeout(timer); clearInterval(monitor); meter?.close(); signal.removeEventListener('abort', stop); release(); }
    signal.throwIfAborted();
    recording(null);
    const context = new OfflineAudioContext(1, 1, 16000);
    const decoded = await context.decodeAudioData(await new Blob(chunks).arrayBuffer());
    const render = new OfflineAudioContext(1, decoded.length, 16000);
    const source = render.createBufferSource();
    source.buffer = decoded;
    source.connect(render.destination);
    source.start();
    const samples = (await render.startRendering()).getChannelData(0);
    const bytes = new Uint8Array(44 + samples.length * 2);
    const data = new DataView(bytes.buffer);
    const tag = (offset, name) => bytes.set(new TextEncoder().encode(name), offset);
    tag(0,'RIFF'); data.setUint32(4,bytes.length-8,true); tag(8,'WAVEfmt ');
    data.setUint32(16,16,true); data.setUint16(20,1,true); data.setUint16(22,1,true);
    data.setUint32(24,16000,true); data.setUint32(28,32000,true);
    data.setUint16(32,2,true); data.setUint16(34,16,true);
    tag(36,'data'); data.setUint32(40,bytes.length-44,true);
    samples.forEach((v,i) => data.setInt16(44+i*2,Math.max(-1,Math.min(1,v))*32767,true));
    if (!samples.some(value => Math.abs(value) > 0.003)) throw Error('No microphone signal. Check the selected input device and try again.');
    if (globalThis.chrome?.runtime?.id) {
      let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i+8192));
      const result = await chrome.runtime.sendMessage({type:'echo-transcribe', audio:btoa(binary), language:language.split('-')[0]});
      signal.throwIfAborted();
      if (result?.error || !result?.text?.trim()) throw Error(result?.error || 'No speech detected. Please try again.');
      return result;
    }
    const body = new FormData();
    body.append('file',new Blob([bytes],{type:'audio/wav'}),'speech.wav');
    body.append('language',language.split('-')[0]);
    body.append('response_format','json');
    const response = await fetch('/api/local-speech',{method:'POST',signal,body});
    if (!response.ok) throw Error('Local transcription unavailable (HTTP '+response.status+').');
    const result = await response.json();
    if (!result.text?.trim()) throw Error('No speech detected. Try recording again.');
    return result;
  } finally { release(); }
}
