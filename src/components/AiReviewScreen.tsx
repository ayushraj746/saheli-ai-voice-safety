import React, { useState } from 'react';
import { CATEGORY_LABELS } from '../data/constants';
import { answerLegalCompanionQuestion, getSupportRecommendations } from '../services/aiPipeline';
import { speakGuidance } from '../services/voiceSynthesis';
import { ConcernCategory, IncidentAnalysis, UiLanguage } from '../types/saheli';

interface AiReviewScreenProps {
  uiLang: UiLanguage;
  isMinor: boolean;
  analysis: IncidentAnalysis;
  onRetryVoice: () => void;
  onConfirmAnalysis: (updated: IncidentAnalysis) => void;
}

export const AiReviewScreen: React.FC<AiReviewScreenProps> = ({
  uiLang,
  isMinor,
  analysis,
  onRetryVoice,
  onConfirmAnalysis,
}) => {
  const isHi = uiLang === 'hi';
  const [category, setCategory] = useState<ConcernCategory>(analysis.category);
  const [summary, setSummary] = useState(analysis.summary);
  const [editing, setEditing] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [confirmedChecked, setConfirmedChecked] = useState(analysis.userConfirmed);
  const [companionQ, setCompanionQ] = useState('');
  const [companionA, setCompanionA] = useState<string | null>(null);

  const recommendations = getSupportRecommendations(category, isMinor);

  const handleAskCompanion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companionQ.trim()) return;
    const ans = answerLegalCompanionQuestion(companionQ);
    setCompanionA(ans);
    speakGuidance(ans, uiLang, true);
  };

  const handleProceed = () => {
    onConfirmAnalysis({
      ...analysis,
      category,
      summary,
      userConfirmed: confirmedChecked,
    });
  };

  return (
    <section className="screen-card" aria-label="AI Understanding and Confirmation">
      <div className="screen-header">
        <button type="button" className="btn-ghost" onClick={onRetryVoice}>
          ← {isHi ? 'दोबारा बोलें' : 'Retry Input'}
        </button>
        <h2>{isHi ? 'AI समझ व पुष्टि' : 'AI Understanding'}</h2>
        <button
          type="button"
          className="chip-btn"
          onClick={() => speakGuidance(summary, uiLang, true)}
        >
          🔊 {isHi ? 'सुनें' : 'Read Aloud'}
        </button>
      </div>

      <div className="meta-row">
        <span className="badge">Lang: {analysis.detectedLanguage.toUpperCase()}</span>
        <span className="badge">Urgency: {analysis.urgency.toUpperCase()}</span>
        <span className="badge">Confidence: {Math.round(analysis.confidence * 100)}%</span>
      </div>

      <div className="field-group">
        <label className="field-label">{isHi ? 'पहचानी गई श्रेणी' : 'Detected Concern Category'}</label>
        <select
          className="text-input"
          value={category}
          onChange={(e) => setCategory(e.target.value as ConcernCategory)}
        >
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="info-panel">
        <div className="row-between">
          <strong>{isHi ? 'साफ़ ट्रांसक्रिप्ट' : 'Cleaned Transcript'}</strong>
          {analysis.rawTranscript !== analysis.transcript && (
            <button type="button" className="link-btn" onClick={() => setShowRaw((v) => !v)}>
              {showRaw ? 'Hide Raw Speech' : 'View Raw Speech'}
            </button>
          )}
        </div>
        <p>{analysis.transcript}</p>
        {showRaw && <p className="muted-meta">Raw: {analysis.rawTranscript}</p>}
      </div>

      <div className="info-panel">
        <div className="row-between">
          <strong>{isHi ? 'तथ्यात्मक सारांश' : 'Factual Summary'}</strong>
          <button type="button" className="link-btn" onClick={() => setEditing((v) => !v)}>
            {editing ? (isHi ? 'हो गया' : 'Done') : isHi ? 'संपादित करें' : 'Edit'}
          </button>
        </div>
        {editing ? (
          <textarea
            rows={3}
            className="textarea-box"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        ) : (
          <p>{summary}</p>
        )}
      </div>

      {analysis.clarifyingQuestions.length > 0 && (
        <div className="info-panel">
          <strong>{isHi ? 'स्पष्टीकरण प्रश्न' : 'Clarifying Questions to Consider'}</strong>
          <ul>
            {analysis.clarifyingQuestions.map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="info-panel">
        <strong>{isHi ? 'सुझाए गए सहायता विकल्प' : 'Recommended Options'}</strong>
        {recommendations.map((rec, i) => (
          <div key={i} className="rec-item">
            <div>
              <strong>{rec.title}</strong>
              <p>{rec.detail}</p>
            </div>
            {rec.telNumber && (
              <a href={`tel:${rec.telNumber}`} className="btn-call small">
                {rec.actionLabel}
              </a>
            )}
          </div>
        ))}
      </div>

      <form className="companion-box" onSubmit={handleAskCompanion}>
        <label className="field-label" htmlFor="companion-q">
          {isHi ? 'सहायता / कानूनी जानकारी पूछें' : 'Ask about Zero FIR, 181, evidence, or rights'}
        </label>
        <div className="inline-form">
          <input
            id="companion-q"
            type="text"
            className="text-input"
            placeholder="e.g., How does Zero FIR work?"
            value={companionQ}
            onChange={(e) => setCompanionQ(e.target.value)}
          />
          <button type="submit" className="btn-secondary">
            {isHi ? 'पूछें' : 'Ask'}
          </button>
        </div>
        {companionA && <p className="companion-answer">{companionA}</p>}
      </form>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={confirmedChecked}
          onChange={(e) => setConfirmedChecked(e.target.checked)}
        />
        <span>
          {isHi
            ? 'मैं पुष्टि करती हूँ कि ऊपर दिया गया सारांश मेरी बात के अनुसार सही है और मैं आगे बढ़ना चाहती हूँ।'
            : 'I confirm this summary accurately reflects my statement and I want to proceed.'}
        </span>
      </label>

      {!confirmedChecked && (
        <p className="guardrail-note">
          {isHi
            ? 'सुरक्षा नियम: आपकी पुष्टि के बिना केस आगे नहीं बढ़ाया जाएगा।'
            : 'Guardrail: Unconfirmed AI summaries are never submitted.'}
        </p>
      )}

      <div className="action-row">
        <button type="button" className="btn-secondary" onClick={onRetryVoice}>
          {isHi ? 'दोबारा करें' : 'Retry'}
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={!confirmedChecked}
          onClick={handleProceed}
        >
          {isHi ? 'पुष्टि करें व लोकेशन चुनें →' : 'Confirm & Continue to Location →'}
        </button>
      </div>
    </section>
  );
};
