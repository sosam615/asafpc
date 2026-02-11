import { AppSettings } from '../types';

// Browser-native sound generation (Oscillators)
export const playSound = (type: 'correct' | 'wrong' | 'click' | 'levelUp') => {
  const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContext) return;

  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;

  if (type === 'correct') {
    // High pitch "Ding"
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if (type === 'wrong') {
    // Low pitch "Buzz"
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(100, now + 0.3);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'click') {
    // Gentle click
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'levelUp') {
    // Arpeggio
    const notes = [440, 554, 659, 880]; // A Major
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      
      const time = now + (i * 0.1);
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.2, time);
      g.gain.exponentialRampToValueAtTime(0.01, time + 0.3);
      o.start(time);
      o.stop(time + 0.3);
    });
  }
};

// Text-to-Speech
export const speakGreek = (text: string, settings: AppSettings) => {
  if (!window.speechSynthesis) return;

  // Cancel current speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'el-GR';
  utterance.rate = settings.speechRate;

  // Try to find a voice that matches gender preference
  const voices = window.speechSynthesis.getVoices();
  const greekVoices = voices.filter(v => v.lang.includes('el'));
  
  if (greekVoices.length > 0) {
    // Very basic heuristic for gender since API doesn't standardly expose it
    // Often 2nd voice is female in some OS, or based on name.
    // If we can't detect, we use pitch to simulate.
    let selectedVoice = greekVoices[0];
    
    // Attempt to guess voice based on preference if multiple exist
    if (settings.voiceGender === 'female') {
       // Look for keywords
       const female = greekVoices.find(v => v.name.includes('Google') || v.name.includes('Female'));
       if (female) selectedVoice = female;
    } else {
       const male = greekVoices.find(v => v.name.includes('Male'));
       if (male) selectedVoice = male;
    }
    
    utterance.voice = selectedVoice;
  }

  // Pitch adjustment for gender simulation if native voice missing
  if (settings.voiceGender === 'male') {
    utterance.pitch = 0.8;
  } else {
    utterance.pitch = 1.2;
  }

  window.speechSynthesis.speak(utterance);
};