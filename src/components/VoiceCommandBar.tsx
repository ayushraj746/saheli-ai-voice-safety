import React, { useState } from 'react';
import { UiLanguage } from '../types/saheli';

interface VoiceCommandBarProps {
  uiLang: UiLanguage;
  onCommand: (rawTranscript: string) => string;
}

export const VoiceCommandBar: React.FC<VoiceCommandBarProps> = ({ uiLang, onCommand }) => {
  const isHi = uiLang === 'hi';
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const startCommandListener = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setFeedback('Voice command mic unavailable in this browser. Tap a command chip below.');
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.lang = isHi ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.onstart = () => {
        setListening(true);
        setFeedback(isHi ? 'सुन रहा हूँ... कमांड बोलें' : 'Listening for command...');
      };
      rec.onresult = (event: any) => {
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        const reply = onCommand(spoken);
        setFeedback(`"${spoken}" → ${reply}`);
      };
      rec.onerror = () => {
        setListening(false);
        setFeedback('Could not hear clearly. Tap a quick voice action below.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const quickCommands = [
    { label: isHi ? '🚨 Emergency 112' : '🚨 Emergency 112', cmd: 'emergency' },
    { label: isHi ? '📞 Fake Call Papa' : '📞 Fake Call Papa', cmd: 'fake call papa' },
    { label: isHi ? '📍 Get Location' : '📍 Get Location', cmd: 'get location' },
    { label: isHi ? '🛡️ Public Forum' : '🛡️ Public Forum', cmd: 'public forum' },
  ];

  return (
    <div className="voice-bar" role="region" aria-label="Hands-free Voice Command Bar">
      <div className="row-between">
        <button
          type="button"
          className={`mic-btn small-mic ${listening ? 'is-recording' : ''}`}
          onClick={startCommandListener}
        >
          {listening
            ? isHi
              ? '⏹ सुन रहा है...'
              : '⏹ Listening...'
            : isHi
            ? '🎙️ वॉइस कमांड बोलें'
            : '🎙️ Speak Voice Command'}
        </button>
        <span className="muted-meta">
          {isHi ? 'बोलें: "Emergency", "Confirm", "Location"' : 'Try: "Emergency", "Confirm", "Forum"'}
        </span>
      </div>

      <div className="demo-pills">
        {quickCommands.map((q) => (
          <button
            key={q.cmd}
            type="button"
            className="pill-btn"
            onClick={() => setFeedback(onCommand(q.cmd))}
          >
            {q.label}
          </button>
        ))}
      </div>

      {feedback && <p className="voice-feedback">{feedback}</p>}
    </div>
  );
};
