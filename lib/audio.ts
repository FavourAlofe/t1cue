let audioContext: AudioContext | null = null;

function getContext() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) audioContext = new Ctor();
  return audioContext;
}

/** Browsers only allow sound after a tap, so call this from a user gesture. */
export function unlockAudio() {
  const ctx = getContext();
  if (ctx && ctx.state !== "running") void ctx.resume().catch(() => undefined);
}

export function playChime(urgent = false) {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state !== "running") {
    // Do not queue notes while blocked: they would all play at once later.
    unlockAudio();
    return;
  }

  const start = ctx.currentTime;
  const notes = urgent
    ? [880, 1174.66, 880, 1174.66, 880, 1174.66]
    : [523.25, 659.25, 783.99];
  const peak = urgent ? 0.6 : 0.35;

  notes.forEach((freq, index) => {
    const at = start + index * 0.2;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? "triangle" : "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.32);
  });

  // Android only; ignored elsewhere.
  if (urgent && "vibrate" in navigator) navigator.vibrate([400, 150, 400]);
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
