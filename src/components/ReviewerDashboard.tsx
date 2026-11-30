import React, { useState } from 'react';
import { CATEGORY_LABELS } from '../data/constants';
import { getAuditLogs, listIncidents, updateIncidentStatus } from '../services/apiClient';
import { CaseWorkflowStatus, ConcernCategory, IncidentCase, UiLanguage } from '../types/saheli';

interface ReviewerDashboardProps {
  uiLang: UiLanguage;
  onBack: () => void;
}

const REVIEWER_PIN = '2026';

export const ReviewerDashboard: React.FC<ReviewerDashboardProps> = ({ uiLang, onBack }) => {
  const isHi = uiLang === 'hi';
  const [pinInput, setPinInput] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ConcernCategory>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all');
  const [cases, setCases] = useState<IncidentCase[]>(() => listIncidents());
  const [reviewerNote, setReviewerNote] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === REVIEWER_PIN) {
      setAuthorized(true);
      setAuthError(null);
      setCases(listIncidents());
    } else {
      setAuthError('Invalid reviewer PIN. Demo PIN is 2026.');
    }
  };

  const handleStatusChange = (caseId: string, nextStatus: CaseWorkflowStatus) => {
    updateIncidentStatus(caseId, nextStatus, reviewerNote || undefined);
    setReviewerNote('');
    setCases(listIncidents());
    setRefreshTick((t) => t + 1);
  };

  if (!authorized) {
    return (
      <section className="screen-card" aria-label="Authorized Reviewer Login">
        <div className="screen-header">
          <button type="button" className="btn-ghost" onClick={onBack}>
            ← {isHi ? 'वापस' : 'Back'}
          </button>
          <h2>{isHi ? 'रिव्यूअर लॉगिन' : 'Authorized Reviewer Login'}</h2>
        </div>

        <p className="subtitle">
          Restricted access for authorized case reviewers. Enter reviewer PIN to inspect submitted
          cases and record status transitions. (Prototype PIN: <strong>2026</strong>)
        </p>

        <form onSubmit={handleLogin} className="field-group">
          <label className="field-label" htmlFor="reviewer-pin">
            Reviewer PIN
          </label>
          <input
            id="reviewer-pin"
            type="password"
            className="text-input"
            placeholder="Enter PIN (2026)"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
          />
          {authError && <p className="error-text">{authError}</p>}
          <button type="submit" className="btn-primary full-width">
            Sign In to Reviewer Queue
          </button>
        </form>
      </section>
    );
  }

  const filtered = cases.filter((c) => {
    const matchCat = categoryFilter === 'all' || c.analysis.category === categoryFilter;
    const matchUrg = urgencyFilter === 'all' || c.analysis.urgency === urgencyFilter;
    return matchCat && matchUrg;
  });

  const auditLogs = getAuditLogs();

  return (
    <section className="screen-card" aria-label="Human Review Dashboard">
      <div className="screen-header">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← {isHi ? 'वापस' : 'Back'}
        </button>
        <h2>{isHi ? 'ह्यूमन रिव्यू डैशबोर्ड' : 'Reviewer Queue'}</h2>
      </div>

      <div className="filter-row">
        <select
          className="text-input"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ConcernCategory)}
        >
          <option value="all">All Categories</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          className="text-input"
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
        >
          <option value="all">All Urgencies</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="rev-note">
          Reviewer Note (Optional)
        </label>
        <input
          id="rev-note"
          type="text"
          className="text-input"
          placeholder="Optional status transition note..."
          value={reviewerNote}
          onChange={(e) => setReviewerNote(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="subtitle">No cases match the selected filters.</p>
      ) : (
        filtered.map((item) => (
          <div key={item.caseId} className="case-card">
            <div className="row-between">
              <strong>{item.caseId}</strong>
              <span className="status-pill">{item.status}</span>
            </div>
            <p className="muted-meta">
              {CATEGORY_LABELS[item.analysis.category]} • Urgency: {item.analysis.urgency}
            </p>
            <p>{item.analysis.summary}</p>
            <div className="status-actions">
              {(['Received', 'Under Review', 'Referred', 'Closed'] as CaseWorkflowStatus[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    className={`chip-btn ${item.status === st ? 'active-chip' : ''}`}
                    onClick={() => handleStatusChange(item.caseId, st)}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>
        ))
      )}

      <div className="audit-box" data-tick={refreshTick}>
        <strong>Audit Log ({auditLogs.length})</strong>
        {auditLogs.slice(0, 8).map((log) => (
          <div key={log.id} className="audit-row">
            <span>
              [{log.actor}] <strong>{log.action}</strong> → {log.resourceId}
            </span>
            <small>{log.details}</small>
          </div>
        ))}
      </div>
    </section>
  );
};
