import React, { useState } from 'react';
import { CATEGORY_LABELS } from '../data/constants';
import {
  addForumComment,
  computeLocationAdvisories,
  deleteForumComment,
  editForumComment,
  getForumSessionUserId,
  getUserForumVotes,
  listForumPosts,
  publishAnonymizedForumPost,
  toggleCorroborateForumPost,
  toggleHelpfulForumPost,
  UserForumVoteMap,
} from '../services/apiClient';
import { speakGuidance } from '../services/voiceSynthesis';
import { ConcernCategory, PublicForumPost, UiLanguage } from '../types/saheli';

interface PublicForumScreenProps {
  uiLang: UiLanguage;
  onBack: () => void;
}

export const PublicForumScreen: React.FC<PublicForumScreenProps> = ({ uiLang, onBack }) => {
  const isHi = uiLang === 'hi';
  const currentUserId = getForumSessionUserId();

  const [posts, setPosts] = useState<PublicForumPost[]>(() => listForumPosts());
  const [votes, setVotes] = useState<UserForumVoteMap>(() => getUserForumVotes());
  const [areaFilter, setAreaFilter] = useState('');
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Inline comment editing state
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  // New alert composer state
  const [showNewAlertComposer, setShowNewAlertComposer] = useState(false);
  const [newLocality, setNewLocality] = useState('');
  const [newCategory, setNewCategory] = useState<ConcernCategory>('harassment');
  const [newTimeWindow, setNewTimeWindow] = useState('');
  const [newSummary, setNewSummary] = useState('');

  const advisories = computeLocationAdvisories(posts);
  const filteredPosts = posts.filter((p) =>
    p.localityTag.toLowerCase().includes(areaFilter.trim().toLowerCase())
  );

  const handlePublishNewAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocality.trim() || !newSummary.trim()) return;
    publishAnonymizedForumPost({
      localityTag: newLocality,
      category: newCategory,
      urgency: 'medium',
      timeWindow: newTimeWindow || 'Recently reported',
      rawSummary: newSummary,
    });
    setPosts(listForumPosts());
    setNewLocality('');
    setNewTimeWindow('');
    setNewSummary('');
    setShowNewAlertComposer(false);
  };

  const handleToggleHelpful = (postId: string) => {
    const res = toggleHelpfulForumPost(postId);
    setPosts(res.posts);
    setVotes(res.votes);
  };

  const handleToggleCorroborate = (postId: string) => {
    const res = toggleCorroborateForumPost(postId);
    setPosts(res.posts);
    setVotes(res.votes);
  };

  const startEditingComment = (commentId: string, currentText: string) => {
    setEditingCommentId(commentId);
    setEditingCommentText(currentText);
  };

  const saveEditedComment = (postId: string, commentId: string) => {
    if (!editingCommentText.trim()) return;
    setPosts(editForumComment(postId, commentId, editingCommentText));
    setEditingCommentId(null);
    setEditingCommentText('');
  };

  const handleDeleteComment = (postId: string, commentId: string) => {
    setPosts(deleteForumComment(postId, commentId));
    if (editingCommentId === commentId) {
      setEditingCommentId(null);
      setEditingCommentText('');
    }
  };

  return (
    <section className="screen-card" aria-label="Public Safety Forum and Location Advisories">
      <div className="screen-header">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← {isHi ? 'वापस' : 'Back'}
        </button>
        <h2>{isHi ? 'पब्लिक सेफ्टी फ़ोरम' : 'Public Safety Forum'}</h2>
        <button
          type="button"
          className="btn-secondary small-btn"
          onClick={() => setShowNewAlertComposer((v) => !v)}
        >
          {showNewAlertComposer ? 'Close' : '+ Post Alert'}
        </button>
      </div>

      <p className="notice-banner">
        {isHi
          ? 'गोपनीयता सुरक्षा: यहाँ किसी भी व्यक्ति का नाम, फ़ोन नंबर या गाड़ी नंबर नहीं दिखाया जाता। एक उपयोगकर्ता प्रति अलर्ट केवल 1 समर्थन/पुष्टि दे सकता है।'
          : 'Privacy Safeguard: Alerts & comments auto-redact names, phone numbers, and vehicle plates. Each user gets 1 toggleable vote per alert and can edit/delete their own comments.'}
      </p>

      {showNewAlertComposer && (
        <form className="info-panel" onSubmit={handlePublishNewAlert}>
          <strong>{isHi ? 'नया अनाम सुरक्षा अलर्ट साझा करें' : 'Post Anonymized Safety Alert'}</strong>
          <div className="field-group">
            <input
              type="text"
              className="text-input"
              placeholder="Area / Locality (e.g., Boring Road, Patna)"
              value={newLocality}
              onChange={(e) => setNewLocality(e.target.value)}
            />
          </div>
          <div className="filter-row">
            <select
              className="text-input"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ConcernCategory)}
            >
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="text-input"
              placeholder="Time window (e.g., Evening 7-9 PM)"
              value={newTimeWindow}
              onChange={(e) => setNewTimeWindow(e.target.value)}
            />
          </div>
          <div className="field-group">
            <textarea
              rows={2}
              className="textarea-box"
              placeholder="Describe general safety context (names/plates are auto-removed)..."
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary full-width">
            Publish Anonymized Alert
          </button>
        </form>
      )}

      {advisories.length > 0 && (
        <div className="advisory-section">
          <h3>
            ⚠️ {isHi ? 'सक्रिय लोकेशन सुरक्षा सलाह' : 'Active Location Advisories'} (
            {advisories.length})
          </h3>
          {advisories.map((adv) => (
            <div key={adv.localityTag} className="advisory-card">
              <div className="row-between">
                <strong>📍 {adv.localityTag}</strong>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => speakGuidance(adv.advisoryMessage, uiLang, true)}
                >
                  🔊 {isHi ? 'सुनें' : 'Listen'}
                </button>
              </div>
              <p>{adv.advisoryMessage}</p>
            </div>
          ))}
        </div>
      )}

      <div className="field-group">
        <input
          type="text"
          className="text-input"
          placeholder={
            isHi
              ? 'इलाके के नाम से फ़िल्टर करें (जैसे Boring Road, Patna)...'
              : 'Filter alerts by area (e.g., Boring Road, Connaught Place)...'
          }
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
        />
      </div>

      <div className="forum-list">
        {filteredPosts.map((post) => {
          const commentsOpen = openCommentsId === post.id;
          const hasHelpfulVote = votes.helpfulPostIds.includes(post.id);
          const hasCorroborated = votes.corroboratedPostIds.includes(post.id);

          return (
            <div key={post.id} className="case-card">
              <div className="row-between">
                <strong>📍 {post.localityTag}</strong>
                <span className="badge">{CATEGORY_LABELS[post.category]}</span>
              </div>
              <p className="muted-meta">
                {post.timeWindow} • {new Date(post.createdAt).toLocaleDateString()}
              </p>
              <p>{post.sanitizedSummary}</p>

              <div className="forum-actions">
                <button
                  type="button"
                  className={`chip-btn ${hasHelpfulVote ? 'active-chip' : ''}`}
                  aria-pressed={hasHelpfulVote}
                  onClick={() => handleToggleHelpful(post.id)}
                  title={
                    hasHelpfulVote
                      ? 'Click to remove your Helpful support'
                      : 'Click to mark Helpful (1 vote per user)'
                  }
                >
                  👍 {hasHelpfulVote ? 'Supported' : 'Helpful'} ({post.helpfulCount || 0})
                </button>
                <button
                  type="button"
                  className={`chip-btn ${hasCorroborated ? 'active-chip' : ''}`}
                  aria-pressed={hasCorroborated}
                  onClick={() => handleToggleCorroborate(post.id)}
                  title={
                    hasCorroborated
                      ? 'Click to undo your confirmation'
                      : 'Confirm you experienced a similar issue here (1 per user)'
                  }
                >
                  🛡️ {hasCorroborated ? 'Confirmed' : 'Faced This Too'} ({post.corroborations})
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => setOpenCommentsId(commentsOpen ? null : post.id)}
                >
                  💬 Comments ({post.comments?.length || 0})
                </button>
              </div>

              {commentsOpen && (
                <div className="comments-panel">
                  {(post.comments || []).length === 0 && (
                    <p className="muted-meta">No comments yet. Share a safe tip below.</p>
                  )}

                  {(post.comments || []).map((c) => {
                    const isOwnComment = c.authorId === currentUserId;
                    const isEditingThis = editingCommentId === c.id;

                    return (
                      <div key={c.id} className="comment-item">
                        <div className="row-between">
                          <div>
                            <strong>{c.authorAlias}</strong>
                            {c.updatedAt && <span className="muted-meta"> • (edited)</span>}
                          </div>
                          {isOwnComment && !isEditingThis && (
                            <div className="comment-owner-actions">
                              <button
                                type="button"
                                className="link-btn"
                                onClick={() => startEditingComment(c.id, c.text)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="link-btn danger-link"
                                onClick={() => handleDeleteComment(post.id, c.id)}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditingThis ? (
                          <div className="inline-form" style={{ marginTop: 6 }}>
                            <input
                              type="text"
                              className="text-input"
                              value={editingCommentText}
                              onChange={(e) => setEditingCommentText(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn-primary small-btn"
                              onClick={() => saveEditedComment(post.id, c.id)}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn-ghost small-btn"
                              onClick={() => setEditingCommentId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <p className="comment-body">{c.text}</p>
                        )}
                      </div>
                    );
                  })}

                  <form
                    className="inline-form"
                    style={{ marginTop: 8 }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const draft = commentDrafts[post.id] || '';
                      if (!draft.trim()) return;
                      setPosts(addForumComment(post.id, draft));
                      setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
                    }}
                  >
                    <input
                      type="text"
                      className="text-input"
                      placeholder="Add safe tip or note (names/phones redacted)..."
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                      }
                    />
                    <button type="submit" className="btn-secondary small-btn">
                      Post
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
