// The only input to inference is mono PCM. Nothing from the clip is uploaded.
const DIST = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const RATE = 16000;
let transcriber;
const post = (type, data={}) => self.postMessage({type, ...data});

async function loadModel() {
  post('loading', {label:'Chargement du moteur de sous-titres…'});
  const {env, pipeline} = await import(DIST + 'transformers.min.js');
  env.allowLocalModels = false;
  env.backends.onnx.wasm.wasmPaths = DIST;
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.proxy = false;
  const received = new Map();
  let last = -1;
  return pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {
    device:'wasm', dtype:'q8',
    progress_callback(evt) {
      if (evt.status !== 'progress' || !evt.file?.endsWith('.onnx')) return;
      received.set(evt.file, evt.loaded || 0);
      const mb = Math.floor([...received.values()].reduce((a,b)=>a+b,0)/1e6);
      if (mb !== last) {
        last = mb;
        post('loading', {label:mb ? 'Chargement de Whisper · '+mb+' Mo' : 'Chargement de Whisper…'});
      }
    }
  });
}

// Keep each window within Whisper's 30 seconds. Find a quiet boundary
// so a word is less likely to get cut in two.
function nextBoundary(samples, start) {
  if (samples.length - start <= 29*RATE) return samples.length;
  let best = Infinity, at = start + 26*RATE;
  for (let i=start+24*RATE; i<start+28*RATE; i+=320) {
    let power = 0;
    for (let j=i-640; j<i+640; j+=4) power += samples[j]**2;
    if (power < best) { best=power; at=i; }
  }
  return at;
}
self.onmessage = async ({data:{samples}}) => {
  let phase='loading';
  try {
    transcriber ??= await loadModel();
    phase='speech';
    const sections=[];
    for (let start=0, end; start<samples.length; start=end) {
      end=nextBoundary(samples,start);
      const pcm=samples.subarray(start,end);
      post('speech',{seconds:Math.round(start/RATE),total:Math.ceil(samples.length/RATE)});
      if (!pcm.some(x=>Math.abs(x)>.002)) continue;
      const options={language:'french',task:'transcribe',do_sample:false,num_beams:1};
      let output;
      try {
        output=await transcriber(pcm,{...options,return_timestamps:'word'});
      } catch {
        // Some runtimes cannot compute attention alignment. Use segment times.
        output=await transcriber(pcm,{...options,return_timestamps:true});
      }
      sections.push({start:start/RATE,end:end/RATE,text:output.text,chunks:output.chunks||[]});
    }
    post('done',{sections});
  } catch (error) {
    console.error('Whisper', phase, error?.message);
    post('error',{phase,reason:String(error?.message||error).slice(0,250)});
  }
};
