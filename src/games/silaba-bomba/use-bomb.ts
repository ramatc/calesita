"use client";

import { useEffect, useRef } from "react";

/**
 * The tick never speeds up: a faster tick near the end would tell everyone
 * when the bomb is about to go off.
 */
export const TICK_INTERVAL_MS = 500;

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

let sharedAudio: AudioContext | null = null;

function getAudio(): AudioContext | null {
  if (sharedAudio) return sharedAudio;
  if (typeof window === "undefined") return null;
  const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  try {
    sharedAudio = Context ? new Context() : null;
    return sharedAudio;
  } catch {
    return null;
  }
}

function playTick(audio: AudioContext) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime;
  oscillator.type = "square";
  oscillator.frequency.value = 1100;
  gain.gain.setValueAtTime(0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.06);
}

function playBoom(audio: AudioContext) {
  const length = Math.floor(audio.sampleRate * 0.8);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 2;
  }
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  gain.gain.value = 0.6;
  source.buffer = buffer;
  source.connect(gain).connect(audio.destination);
  source.start();
}

/** Browsers only let sound start from a tap, so call this from the tap that lights the bomb. */
export function unlockBombAudio() {
  void getAudio()?.resume().catch(() => undefined);
}

/**
 * Ticks at a steady pace while the bomb burns and calls onExplode once at the
 * hidden deadline, including when the page loads after it already passed.
 */
export function useBomb(explodesAtMs: number | null, onExplode: () => void) {
  const onExplodeRef = useRef(onExplode);

  useEffect(() => {
    onExplodeRef.current = onExplode;
  });

  useEffect(() => {
    if (explodesAtMs === null) return;
    const audio = getAudio();

    const ticking = setInterval(() => {
      if (audio) playTick(audio);
    }, TICK_INTERVAL_MS);
    const fuse = setTimeout(
      () => {
        clearInterval(ticking);
        if (audio) playBoom(audio);
        navigator.vibrate?.(400);
        onExplodeRef.current();
      },
      Math.max(0, explodesAtMs - Date.now()),
    );

    return () => {
      clearInterval(ticking);
      clearTimeout(fuse);
    };
  }, [explodesAtMs]);
}
