import { WEDDING_CONFIG } from "../config/wedding.js?v=v21";

/**
 * Bộ phát nhạc nền cưới 2 chế độ:
 * 1. Nếu useCustomMp3 = true & có file `assets/audio/bgm.mp3` -> phát trực tiếp bản nhạc Remix TikTok của bạn.
 * 2. Chế độ Demo mặc định -> chơi groove hòa tấu vui tươi nhịp 116 BPM (plucked marimba/synth + bass nhẹ)
 *    bằng Web Audio API để cảm nhận đúng năng lượng trẻ trung trước khi ghép file MP3 thật.
 */
export function createMusicController(buttonEl) {
  let isPlaying = false;
  let activeEngine = null; // "mp3" | "synth" | null
  let audioEl = null;
  let audioCtx = null;
  let masterGain = null;
  let schedulerTimer = null;
  let stepIndex = 0;

  // Vòng hợp âm tươi vui kiểu Pop-Remix D-Major (D -> A -> Bm -> G), 116 BPM (~258ms / phách 8)
  const MELODY_STEPS = [
    // Bar 1 (Dmaj7)
    { note: 587.33, bass: 146.83, kick: true },
    { note: 440.0 },
    { note: 554.37, hihat: true },
    { note: 659.25 },
    { note: 587.33, bass: 146.83, kick: true },
    { note: 739.99 },
    { note: 659.25, hihat: true },
    { note: 587.33 },
    // Bar 2 (A)
    { note: 554.37, bass: 110.0, kick: true },
    { note: 440.0 },
    { note: 493.88, hihat: true },
    { note: 554.37 },
    { note: 659.25, bass: 110.0, kick: true },
    { note: 554.37 },
    { note: 493.88, hihat: true },
    { note: 440.0 },
    // Bar 3 (Bm7)
    { note: 493.88, bass: 123.47, kick: true },
    { note: 369.99 },
    { note: 440.0, hihat: true },
    { note: 587.33 },
    { note: 554.37, bass: 123.47, kick: true },
    { note: 493.88 },
    { note: 440.0, hihat: true },
    { note: 369.99 },
    // Bar 4 (Gmaj7 -> A)
    { note: 392.0, bass: 98.0, kick: true },
    { note: 493.88 },
    { note: 587.33, hihat: true },
    { note: 739.99 },
    { note: 659.25, bass: 110.0, kick: true },
    { note: 587.33 },
    { note: 554.37, hihat: true },
    { note: 659.25 },
  ];

  function updateButtonUI() {
    if (!buttonEl) return;
    buttonEl.classList.toggle("is-playing", isPlaying);
    buttonEl.setAttribute("aria-pressed", String(isPlaying));
    document.body.classList.toggle("is-music-playing", isPlaying);

    const label = isPlaying
      ? "Tạm dừng nhạc nền"
      : WEDDING_CONFIG.music.trackLabel || "Bật nhạc";
    buttonEl.setAttribute("aria-label", label);
    buttonEl.title = label;
  }

  function playPluck(freq, time, duration, gainVal) {
    if (!audioCtx || !masterGain) return;
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    const g2 = audioCtx.createGain();

    osc.type = "triangle";
    osc2.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time);
    g2.gain.setValueAtTime(0.18, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + duration);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);
    g.connect(masterGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + duration + 0.04);
    osc2.stop(time + duration + 0.04);
  }

  function playSoftKick(time) {
    if (!audioCtx || !masterGain) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.14);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.24, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  function playSoftSnap(time) {
    if (!audioCtx || !masterGain) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1850, time);
    osc.frequency.exponentialRampToValueAtTime(620, time + 0.04);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.045, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.065);
  }

  function startSynth() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
    masterGain.gain.linearRampToValueAtTime(0.22, now + 0.8);

    if (schedulerTimer) clearInterval(schedulerTimer);

    const triggerStep = () => {
      if (!isPlaying || !audioCtx) return;
      const t = audioCtx.currentTime + 0.03;
      const step = MELODY_STEPS[stepIndex % MELODY_STEPS.length];
      if (step.note) playPluck(step.note, t, 0.46, 0.17);
      if (step.bass) playPluck(step.bass, t, 0.85, 0.26);
      if (step.kick) playSoftKick(t);
      if (step.hihat) playSoftSnap(t);
      stepIndex += 1;
    };

    activeEngine = "synth";
    triggerStep();
    schedulerTimer = setInterval(triggerStep, 258);
  }

  function stopSynth() {
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
  }

  function ensureAudioElement() {
    if (audioEl || !WEDDING_CONFIG.music.useCustomMp3 || !WEDDING_CONFIG.music.mp3Path) {
      return audioEl;
    }
    audioEl = new Audio(WEDDING_CONFIG.music.mp3Path);
    audioEl.preload = "auto";
    audioEl.loop = true;
    audioEl.volume = WEDDING_CONFIG.music.volume ?? 0.45;
    return audioEl;
  }

  function warmup() {
    if (!WEDDING_CONFIG.music.enabled) return;
    try {
      const el = ensureAudioElement();
      el?.load();
    } catch {}
  }

  async function start() {
    if (!WEDDING_CONFIG.music.enabled || isPlaying) return;
    isPlaying = true;
    updateButtonUI();

    if (WEDDING_CONFIG.music.useCustomMp3 && WEDDING_CONFIG.music.mp3Path) {
      try {
        const el = ensureAudioElement();
        if (el) {
          await el.play();
          activeEngine = "mp3";
          return;
        }
      } catch {
        audioEl = null;
      }
    }

    startSynth();
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    updateButtonUI();
    if (audioEl) audioEl.pause();
    stopSynth();
  }

  function toggle() {
    if (isPlaying) stop();
    else start();
  }

  if (buttonEl) {
    if (!WEDDING_CONFIG.music.enabled) {
      buttonEl.style.display = "none";
    } else {
      buttonEl.addEventListener("click", toggle);
      updateButtonUI();
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!isPlaying) return;
    if (document.hidden) {
      if (activeEngine === "mp3" && audioEl) audioEl.pause();
      else if (activeEngine === "synth") stopSynth();
    } else if (activeEngine === "mp3" && audioEl) {
      audioEl.play().catch(() => {});
    } else if (activeEngine === "synth") {
      startSynth();
    }
  });

  return { start, stop, toggle, warmup, getIsPlaying: () => isPlaying };
}
