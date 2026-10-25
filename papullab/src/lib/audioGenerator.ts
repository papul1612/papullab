export type AmbientType = 'rain' | 'starship' | 'binaural' | 'stream' | 'void';

let audioCtx: AudioContext | null = null;
let activeNodes: AudioNode[] = [];
let activeSource: AudioScheduledSourceNode | null = null;

export const initAudioCtx = () => {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

export const stopAmbient = () => {
  if (activeSource) {
    try {
      activeSource.stop();
    } catch (e) {}
    activeSource = null;
  }
  activeNodes.forEach(node => {
    try {
      node.disconnect();
    } catch (e) {}
  });
  activeNodes = [];
};

export const suspendAudioCtx = () => {
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend();
  }
};

export const startAmbient = (type: AmbientType) => {
  stopAmbient();
  const ctx = initAudioCtx();

  // Master Gain to ensure it's not too loud
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(ctx.destination);
  activeNodes.push(masterGain);

  switch (type) {
    case 'rain': {
      // Brown Noise + Lowpass = Rain rumble
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5;
      }
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;

      source.connect(filter);
      filter.connect(masterGain);
      
      source.start(0);
      activeSource = source;
      activeNodes.push(source, filter);
      break;
    }

    case 'starship': {
      // Deep resonant hum with LFO
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.value = 55; // Deep bass
      osc2.frequency.value = 54.5; // Slight detune for thickness

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 150;
      filter.Q.value = 5;

      // LFO to modulate filter frequency
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.2; // Very slow sweep
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 50;
      
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);

      osc1.start();
      osc2.start();
      lfo.start();
      
      // Use osc1 as the "activeSource" just to track stopping, though stopAmbient disconnects everything anyway
      activeSource = osc1; 
      activeNodes.push(osc1, osc2, lfo, lfoGain, filter);
      break;
    }

    case 'binaural': {
      // 200Hz left ear, 204Hz right ear
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 200;
      oscR.frequency.value = 204;

      const merger = ctx.createChannelMerger(2);
      oscL.connect(merger, 0, 0); // Connect to Left
      oscR.connect(merger, 0, 1); // Connect to Right

      const gain = ctx.createGain();
      gain.gain.value = 0.3; // Binaural beats should be subtle

      merger.connect(gain);
      gain.connect(masterGain);

      oscL.start();
      oscR.start();
      
      activeSource = oscL;
      activeNodes.push(oscL, oscR, merger, gain);
      break;
    }

    case 'stream': {
      // Sweeping bandpass white noise
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 800;
      filter.Q.value = 2;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.1;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 400; // Sweep range

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      source.connect(filter);
      filter.connect(masterGain);

      source.start();
      lfo.start();

      activeSource = source;
      activeNodes.push(source, lfo, lfoGain, filter);
      break;
    }

    case 'void': {
      // Extremely low, isolated rumble
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 40;

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < noiseBuffer.length; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = 100;

      noise.connect(noiseFilter);
      
      const mixedGain = ctx.createGain();
      mixedGain.gain.value = 0.4;

      osc.connect(mixedGain);
      noiseFilter.connect(mixedGain);
      mixedGain.connect(masterGain);

      osc.start();
      noise.start();

      activeSource = noise;
      activeNodes.push(osc, noise, noiseFilter, mixedGain);
      break;
    }
  }
};
