export function createAudio() {
  let context, master, engine, engineGain;
  let enabled = false;
  async function toggle() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      engine = context.createOscillator();
      engine.type = 'triangle';
      engine.frequency.value = 48;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engine.connect(engineGain).connect(master);
      engine.start();
    }
    await context.resume();
    enabled = !enabled;
    master.gain.setTargetAtTime(
      enabled ? 0.32 : 0,
      context.currentTime,
      0.08,
    );
    return enabled;
  }
  function drive(active, boost) {
    if (!context || !enabled) return;
    const now = context.currentTime;
    engine.frequency.setTargetAtTime(boost ? 77 : 48, now, 0.14);
    engineGain.gain.setTargetAtTime(active ? 0.22 : 0, now, 0.14);
  }
  function cue(event) {
    if (!enabled) return;
    const motifs = {
      sonar: [1160, 840],
      low: [145],
      core: [440, 660, 880],
      air: [300, 450],
      exit: [440, 550, 660, 880],
      hit: [85, 58],
      sector: [293, 440, 587],
      won: [330, 440, 587, 784],
    };
    for (const [i, frequency] of (motifs[event] ?? []).entries()) {
      const now = context.currentTime + i * 0.095;
      const osc = context.createOscillator();
      const envelope = context.createGain();
      osc.type = event === 'hit' ? 'triangle' : 'sine';
      osc.frequency.value = frequency;
      envelope.gain.setValueAtTime(0.001, now);
      envelope.gain.exponentialRampToValueAtTime(0.48, now + 0.024);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.43);
      osc.connect(envelope).connect(master);
      osc.start(now);
      osc.stop(now + 0.44);
    }
  }
  return { toggle, drive, cue };
}