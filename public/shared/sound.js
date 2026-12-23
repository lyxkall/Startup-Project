let audio;
function chime(volume) {
  audio ??= new AudioContext();
  audio.resume();
  [660, 990].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * 0.12;
    o.frequency.value = f;
    g.gain.setValueAtTime(Math.max(0.001, volume * 0.25), at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    o.connect(g).connect(audio.destination);
    o.start(at); o.stop(at + 0.5);
  });
}

/** Plays an overlay's sound setting. Returns the audio element for custom files. */
export function play({ soundOn, sound, volume }) {
  if (!soundOn || !sound) return null;
  if (sound === 'chime') { chime(volume / 100); return null; }
  const player = new Audio(sound);
  player.volume = volume / 100;
  player.play().catch(() => {});
  return player;
}
