"use client";
import { useEffect, useRef, useState } from "react";

export function useSound() {
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.6); // Default volume 60%
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  
  // Ambient nodes references
  const windNodeRef = useRef<BiquadFilterNode | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const birdTimerRef = useRef<any>(null);
  const lfoTimerRef = useRef<any>(null);

  // Initialize Audio Context on demand
  const initAudio = () => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  // Play a simple UI mechanical click
  const playClick = () => {
    if (isMuted) return;
    const ctx = initAudio();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.08 * volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  };

  // Play a robot interaction beep
  const playBeep = (freq = 900, duration = 0.08) => {
    if (isMuted) return;
    const ctx = initAudio();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.8, ctx.currentTime + duration);

    gain.gain.setValueAtTime(0.05 * volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  };

  // Play a cute robot walk whirr
  const playWalk = () => {
    if (isMuted) return;
    const ctx = initAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(220, now + 0.2);
    osc.frequency.linearRampToValueAtTime(180, now + 0.4);

    // Apply a subtle vibrato (LFO)
    const vibrato = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    vibrato.frequency.value = 15; // 15 Hz modulation
    vibratoGain.gain.value = 10; // Vibrato depth

    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.04 * volume, now);
    gain.gain.linearRampToValueAtTime(0.06 * volume, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    vibrato.start(now);
    osc.start(now);

    vibrato.stop(now + 0.4);
    osc.stop(now + 0.4);
  };

  // Robot wave: happy beep sequence
  const playWave = () => {
    if (isMuted) return;
    const ctx = initAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const time = now + index * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.03 * volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.15);
    });
  };

  // Robot dance: rhythmic synth bleeps
  const playDance = () => {
    if (isMuted) return;
    const ctx = initAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sequence = [
      { freq: 440, time: 0 },
      { freq: 554, time: 0.12 },
      { freq: 659, time: 0.24 },
      { freq: 554, time: 0.36 },
      { freq: 880, time: 0.48 },
      { freq: 659, time: 0.60 },
      { freq: 987, time: 0.72 },
    ];

    sequence.forEach((note) => {
      const time = now + note.time;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1200;

      osc.frequency.setValueAtTime(note.freq, time);
      gain.gain.setValueAtTime(0.02 * volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.1);
    });
  };

  // Generate procedural wind/rustling ambient sound
  const startAmbient = () => {
    const ctx = initAudio();
    if (!ctx || ambientPlaying) return;

    const now = ctx.currentTime;
    
    // Create white noise buffer
    const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseNode = ctx.createBufferSource();
    noiseNode.buffer = noiseBuffer;
    noiseNode.loop = true;

    // Filter white noise to create wind-like rustling
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 400;
    filter.Q.value = 1.5;

    const gain = ctx.createGain();
    const currentGain = isMuted ? 0 : volume * 0.16; // scaled volume
    gain.gain.setValueAtTime(currentGain, now);

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noiseNode.start(now);

    windNodeRef.current = filter;
    windGainRef.current = gain;
    setAmbientPlaying(true);

    // Dynamic wind modulation LFO
    let angle = 0;
    lfoTimerRef.current = setInterval(() => {
      if (!windNodeRef.current || !windGainRef.current) return;
      angle += 0.05;
      windNodeRef.current.frequency.setValueAtTime(450 + Math.sin(angle) * 150, ctx.currentTime);
      
      const baseGain = isMuted ? 0 : volume * 0.16;
      const waveGain = baseGain + Math.sin(angle * 0.7) * (baseGain * 0.3); // Oscillation +/- 30%
      windGainRef.current.gain.setValueAtTime(Math.max(0, waveGain), ctx.currentTime);
    }, 100);

    // Occasional bird chirps
    const triggerBirdChirp = () => {
      if (isMuted || volume === 0) return;
      const chirpTime = ctx.currentTime;
      const startFreq = 2200 + Math.random() * 1000;
      
      const chirps = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < chirps; i++) {
        const chirpStart = chirpTime + i * 0.15;
        const osc = ctx.createOscillator();
        const chirpGain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(startFreq, chirpStart);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 1.3, chirpStart + 0.06);

        const baseChirpGain = 0.006 * volume;
        chirpGain.gain.setValueAtTime(baseChirpGain, chirpStart);
        chirpGain.gain.exponentialRampToValueAtTime(0.0001, chirpStart + 0.08);

        osc.connect(chirpGain);
        chirpGain.connect(ctx.destination);

        osc.start(chirpStart);
        osc.stop(chirpStart + 0.08);
      }
    };

    birdTimerRef.current = setInterval(() => {
      if (!isMuted && Math.random() > 0.4) {
        triggerBirdChirp();
      }
    }, 7000);

    (noiseNode as any)._source = noiseNode;
  };

  const stopAmbient = () => {
    if (lfoTimerRef.current) {
      clearInterval(lfoTimerRef.current);
      lfoTimerRef.current = null;
    }
    if (birdTimerRef.current) {
      clearInterval(birdTimerRef.current);
      birdTimerRef.current = null;
    }
    setAmbientPlaying(false);
  };

  // Adjust volume gain node immediately when volume or mute state changes
  useEffect(() => {
    if (windGainRef.current) {
      const targetGain = isMuted ? 0 : volume * 0.16;
      windGainRef.current.gain.setValueAtTime(targetGain, audioCtxRef.current?.currentTime || 0);
    }
    if (!isMuted && !ambientPlaying) {
      startAmbient();
    }
  }, [isMuted, volume]);

  // Handle Autoplay - start audio on first user click, tap, or keypress
  useEffect(() => {
    const handleFirstInteraction = () => {
      const ctx = initAudio();
      if (ctx) {
        if (!isMuted && !ambientPlaying) {
          startAmbient();
        }
        // Remove listeners once sound starts
        window.removeEventListener("click", handleFirstInteraction);
        window.removeEventListener("keydown", handleFirstInteraction);
        window.removeEventListener("touchstart", handleFirstInteraction);
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("click", handleFirstInteraction);
      window.addEventListener("keydown", handleFirstInteraction);
      window.addEventListener("touchstart", handleFirstInteraction);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("click", handleFirstInteraction);
        window.removeEventListener("keydown", handleFirstInteraction);
        window.removeEventListener("touchstart", handleFirstInteraction);
      }
      stopAmbient();
    };
  }, [isMuted, volume, ambientPlaying]);

  return {
    isMuted,
    setIsMuted,
    volume,
    setVolume,
    playClick,
    playBeep,
    playWalk,
    playWave,
    playDance,
    ambientPlaying,
  };
}
