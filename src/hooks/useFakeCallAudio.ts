import { useCallback, useEffect, useRef, useState } from 'react';
import { speakGuidance, stopSpeaking } from '../services/voiceSynthesis';
import { UiLanguage } from '../types/saheli';

export function useFakeCallAudio(uiLang: UiLanguage = 'en') {
  const [activeCaller, setActiveCaller] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [muted, setMuted] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);
  const mutedRef = useRef(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const stopTimersAndAudio = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    stopSpeaking();
    if ('vibrate' in navigator) {
      navigator.vibrate(0);
    }
  }, []);

  const ensureAudioContext = useCallback(async (): Promise<AudioContext | null> => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playDualToneRing = useCallback(async () => {
    if (mutedRef.current) return;
    const ctx = await ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bursts = [0, 0.55];
    bursts.forEach((offset) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(523.25, now + offset);
      osc2.frequency.setValueAtTime(659.25, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.42, now + offset + 0.04);
      gain.gain.setValueAtTime(0.42, now + offset + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.42);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now + offset);
      osc2.start(now + offset);
      osc1.stop(now + offset + 0.43);
      osc2.stop(now + offset + 0.43);
    });
  }, [ensureAudioContext]);

  const triggerFakeCall = useCallback(
    async (callerName: string) => {
      stopTimersAndAudio();
      setActiveCaller(callerName);
      setAnswered(false);
      setSecondsElapsed(0);
      await playDualToneRing();
      if ('vibrate' in navigator) {
        navigator.vibrate([400, 200, 400]);
      }
      intervalRef.current = window.setInterval(() => {
        playDualToneRing();
      }, 2200);
    },
    [playDualToneRing, stopTimersAndAudio]
  );

  const answerFakeCall = useCallback(() => {
    stopTimersAndAudio();
    setAnswered(true);
    setSecondsElapsed(0);

    const line =
      uiLang === 'hi'
        ? 'हाँ बेटा, मैं बस दो मिनट में मेन गेट के पास पहुँच रहा हूँ, वहीं सुरक्षित खड़ी रहो।'
        : 'Hello beta, I am just two minutes away near the main gate. Stay right where you are, I am reaching now.';
    speakGuidance(line, uiLang, !mutedRef.current);

    intervalRef.current = window.setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);
  }, [stopTimersAndAudio, uiLang]);

  const dismissFakeCall = useCallback(() => {
    stopTimersAndAudio();
    setActiveCaller(null);
    setAnswered(false);
    setSecondsElapsed(0);
  }, [stopTimersAndAudio]);

  useEffect(() => () => stopTimersAndAudio(), [stopTimersAndAudio]);

  return {
    activeCaller,
    answered,
    muted,
    setMuted,
    secondsElapsed,
    triggerFakeCall,
    answerFakeCall,
    dismissFakeCall,
    playDualToneRing,
  };
}
