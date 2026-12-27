import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { getInitials, timeAgo } from '../../utils/format.js';

const MAX_LENGTH = 1000;

/**
 * Comments for one post: list, add, edit (author only), delete (author or post owner).
 * theme: 'dark' (feed) | 'light' (post page). Styles live in styles/social.css.
 */
export default function CommentSection({ postId, postOwnerId, theme = 'dark', onCountChange }) {
  const { user } = useAuth();

  const [comments, setComments] = useState(null); // null = loading
  const [loadError, setLoadError] = useState('');
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [rowError, setRowError] = useState({ id: null, message: '' });

  // Keep the latest callback without re-running the loader when the parent re-renders
  const countCallback = useRef(onCountChange);
  countCallback.current = onCountChange;

  useEffect(() => {
    let cancelled = false;
    setComments(null);
    setLoadError('');

    api
      .get(`/api/posts/${postId}/comments`)
      .then((list) => {
        if (cancelled) return;
        setComments(list);
        countCallback.current?.(list.length);
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) {
          setLoadError('Unable to load comments.');
          setComments([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function addComment(event) {
    event?.preventDefault();
    const content = draft.trim();
    if (!content || posting) return;

    setPosting(true);
    setFormError('');
    try {
      const { comment, commentCount } = await api.post(`/api/posts/${postId}/comments`, { content });
      setComments((prev) => [...(prev ?? []), comment]);
      setDraft('');
      countCallback.current?.(commentCount);
    } catch (error) {
      setFormError(error.message || 'Unable to post your comment.');
    } finally {
      setPosting(false);
    }
  }

  function startEdit(comment) {
    setEditingId(comment.id);
    setEditText(comment.content);
    setRowError({ id: null, message: '' });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText('');
  }

  async function saveEdit(comment) {
    const content = editText.trim();
    if (!content || savingId) return;
    if (content === comment.content) return cancelEdit();

    setSavingId(comment.id);
    setRowError({ id: null, message: '' });
    try {
      const updated = await api.put(`/api/comments/${comment.id}`, { content });
      setComments((prev) => prev.map((c) => (c.id === comment.id ? updated : c)));
      cancelEdit();
    } catch (error) {
      setRowError({ id: comment.id, message: error.message || 'Unable to save your changes.' });
    } finally {
      setSavingId(null);
    }
  }

  async function deleteComment(comment) {
    if (!window.confirm('Delete this comment?')) return;
    try {
      const { commentCount } = await api.del(`/api/comments/${comment.id}`);
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      if (editingId === comment.id) cancelEdit();
      countCallback.current?.(commentCount);
    } catch (error) {
      setRowError({ id: comment.id, message: error.message || 'Unable to delete the comment.' });
    }
  }

  // Ctrl/Cmd + Enter submits, Escape cancels an edit
  const submitOnShortcut = (submit) => (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  };

  const isPostOwner = String(postOwnerId) === String(user.id);

  return (
    <section className={`dc-comments ${theme === 'light' ? 'dc-light' : ''}`}>
      <h4 className="dc-comments-title">
        Comments{comments ? ` (${comments.length})` : ''}
      </h4>

      <form className="dc-comment-form" onSubmit={addComment}>
        <textarea
          className="dc-input"
          rows={2}
          maxLength={MAX_LENGTH}
          placeholder="Write a comment…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={submitOnShortcut(addComment)}
          aria-label="Write a comment"
        />
        <div className="dc-form-row">
          <span className="dc-char-count">
            {draft.length}/{MAX_LENGTH}
          </span>
          <button type="submit" className="dc-btn dc-btn-primary" disabled={posting || !draft.trim()}>
            {posting ? 'Posting…' : 'Comment'}
          </button>
        </div>
        {formError && <p className="dc-error">{formError}</p>}
      </form>

      {comments === null && <p className="dc-empty">Loading comments…</p>}
      {loadError && <p className="dc-error">{loadError}</p>}
      {comments && !loadError && comments.length === 0 && (
        <p className="dc-empty">No comments yet. Start the conversation.</p>
      )}

      <ul className="dc-comment-list">
        {(comments ?? []).map((comment) => {
          const isAuthor = String(comment.userId) === String(user.id);
          const canDelete = isAuthor || isPostOwner;
          const isEditing = editingId === comment.id;

          return (
            <li className="dc-comment" key={comment.id}>
              <Link to={`/profile/${comment.userId}`} className="dc-avatar" title={comment.fullName}>
                {comment.profileImage ? (
                  <img src={comment.profileImage} alt="" />
                ) : (
                  getInitials(comment.fullName)
                )}
              </Link>

              <div className="dc-comment-body">
                <div className="dc-comment-head">
                  <Link to={`/profile/${comment.userId}`} className="dc-author">
                    {comment.fullName}
                  </Link>
                  <span className="dc-username">@{comment.username}</span>
                  <span className="dc-time" title={new Date(comment.createdAt).toLocaleString()}>
                    {timeAgo(comment.createdAt)}
                  </span>
                  {comment.editedAt && (
                    <span className="dc-edited" title={new Date(comment.editedAt).toLocaleString()}>
                      (edited)
                    </span>
                  )}
                </div>

                {isEditing ? (
                  <>
                    <textarea
                      className="dc-input"
                      rows={3}
                      maxLength={MAX_LENGTH}
                      value={editText}
                      autoFocus
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') cancelEdit();
                        else submitOnShortcut(() => saveEdit(comment))(e);
                      }}
                      aria-label="Edit your comment"
                    />
                    <div className="dc-comment-actions">
                      <button
                        type="button"
                        className="dc-btn dc-btn-primary"
                        disabled={savingId === comment.id || !editText.trim()}
                        onClick={() => saveEdit(comment)}
                      >
                        {savingId === comment.id ? 'Saving…' : 'Save'}
                      </button>
                      <button type="button" className="dc-btn dc-btn-ghost" onClick={cancelEdit}>
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="dc-comment-text">{comment.content}</p>
                    {(isAuthor || canDelete) && (
                      <div className="dc-comment-actions">
                        {isAuthor && (
                          <button type="button" className="dc-link-btn" onClick={() => startEdit(comment)}>
                            Edit
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="dc-link-btn dc-danger"
                            onClick={() => deleteComment(comment)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}

                {rowError.id === comment.id && <p className="dc-error">{rowError.message}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
