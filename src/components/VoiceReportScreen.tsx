import React, { useEffect, useRef, useState } from 'react';
import { DEMO_INCIDENT_SCENARIOS } from '../data/constants';
import { cleanSpeechFillers } from '../services/aiPipeline';
import { LanguageCode, UiLanguage } from '../types/saheli';

interface VoiceReportScreenProps {
  uiLang: UiLanguage;
  initialText?: string;
  onBack: () => void;
  onSubmitText: (text: string, langHint: LanguageCode, source: 'voice' | 'text' | 'demo') => Promise<void>;
}

export const VoiceReportScreen: React.FC<VoiceReportScreenProps> = ({
  uiLang,
  initialText = '',
  onBack,
  onSubmitText,
}) => {
  const isHi = uiLang === 'hi';
  const [text, setText] = useState(initialText);
  const [langHint, setLangHint] = useState<LanguageCode>('hinglish');
  const [recording, setRecording] = useState(false);
  const [showCleanedPreview, setShowCleanedPreview] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore cleanup error
      }
    };
  }, []);

  const startVoiceCapture = () => {
    setErrorMsg(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg(
        'Browser speech recognition is unavailable here. Use a sample scenario, Wispr Flow dictation, or type below.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = langHint === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => setRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((r: any) => r[0]?.transcript || '')
          .join(' ');
        setText(transcript);
      };
      recognition.onerror = (event: any) => {
        setRecording(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMsg('Microphone permission was denied. Type manually or retry after allowing mic.');
        } else {
          setErrorMsg('Speech was unclear or interrupted. Tap Retry or edit the text manually.');
        }
      };
      recognition.onend = () => setRecording(false);

      recognition.start();
    } catch {
      setRecording(false);
      setErrorMsg('Unable to start microphone. Type your message manually below.');
    }
  };

  const stopVoiceCapture = () => {
    setRecording(false);
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // Ignore
    }
  };

  const handleAnalyzeClick = async () => {
    if (!text.trim()) {
      setErrorMsg(
        isHi
          ? 'कृपया पहले बोलें या अपना विवरण लिखें।'
          : 'Please speak or type what happened before analyzing.'
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmitText(text, langHint, recording ? 'voice' : 'text');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not analyze input. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const cleanedText = cleanSpeechFillers(text);

  return (
    <section className="screen-card" aria-label="Voice and Text Reporting">
      <div className="screen-header">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← {isHi ? 'वापस' : 'Back'}
        </button>
        <h2>{isHi ? 'आवाज़ या टेक्स्ट में बताएं' : 'Voice or Text Support'}</h2>
      </div>

      <div className="field-group">
        <label className="field-label">{isHi ? 'बोली / भाषा मोड' : 'Speech / Language Mode'}</label>
        <div className="seg-row">
          {(['hinglish', 'hi', 'en'] as LanguageCode[]).map((code) => (
            <button
              key={code}
              type="button"
              className={`seg-btn ${langHint === code ? 'active' : ''}`}
              onClick={() => setLangHint(code)}
            >
              {code === 'hinglish' ? 'Hinglish' : code === 'hi' ? 'हिंदी' : 'English'}
            </button>
          ))}
        </div>
      </div>

      <div className="mic-panel">
        <button
          type="button"
          className={`mic-btn ${recording ? 'is-recording' : ''}`}
          onClick={recording ? stopVoiceCapture : startVoiceCapture}
        >
          {recording
            ? isHi
              ? '⏹ रिकॉर्डिंग रोकें (Stop)'
              : '⏹ Stop Recording'
            : isHi
            ? '🎙️ बोलना शुरू करें (Start Mic)'
            : '🎙️ Start Voice Recording'}
        </button>
        <p className="mic-status">
          {recording
            ? isHi
              ? 'सुन रहा है... स्पष्ट बोलें।'
              : 'Listening... speak clearly or tap Stop.'
            : isHi
            ? 'माइक बंद है — आप बोल सकते हैं, Wispr Flow से डिक्टेट कर सकते हैं, या नीचे लिख सकते हैं।'
            : 'Mic idle — speak aloud, dictate via Wispr Flow, or type below.'}
        </p>
      </div>

      <div className="demo-strip">
        <span>{isHi ? 'डेमो उदाहरण:' : 'Sample scenarios:'}</span>
        <div className="demo-pills">
          {DEMO_INCIDENT_SCENARIOS.map((demo) => (
            <button
              key={demo.id}
              type="button"
              className="pill-btn"
              onClick={() => {
                setErrorMsg(null);
                setText(demo.sampleText);
              }}
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="incident-textarea">
          {isHi ? 'विवरण (संपादित करने योग्य)' : 'Incident Description (Wispr-Ready Dictation Box)'}
        </label>
        <textarea
          id="incident-textarea"
          rows={4}
          className="textarea-box"
          placeholder={
            isHi
              ? 'यहाँ बोलकर या लिखकर बताएं कि क्या हुआ...'
              : 'Speak or type what happened in English, Hindi, or Hinglish...'
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {text.trim() && cleanedText !== text.trim() && (
        <div className="info-panel">
          <div className="row-between">
            <strong>{isHi ? 'साफ़ किया गया ट्रांसक्रिप्ट' : 'Filler-Cleaned Transcript'}</strong>
            <button
              type="button"
              className="link-btn"
              onClick={() => setShowCleanedPreview((v) => !v)}
            >
              {showCleanedPreview ? 'Hide' : 'Show'}
            </button>
          </div>
          {showCleanedPreview && <p>{cleanedText}</p>}
        </div>
      )}

      {errorMsg && (
        <div className="error-box" role="alert">
          <p>{errorMsg}</p>
          <button type="button" className="btn-ghost" onClick={startVoiceCapture}>
            Retry Mic
          </button>
        </div>
      )}

      <div className="action-row">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setText('');
            setErrorMsg(null);
          }}
        >
          Clear
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={submitting}
          onClick={handleAnalyzeClick}
        >
          {submitting
            ? isHi
              ? 'विश्लेषण हो रहा है...'
              : 'Analyzing...'
            : isHi
            ? 'AI समझ देखें →'
            : 'Review AI Understanding →'}
        </button>
      </div>
    </section>
  );
};
