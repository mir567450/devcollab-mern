import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useLike from '../../hooks/useLike.js';
import CommentSection from '../social/CommentSection.jsx';

export default function PostCard({ post, index, currentUserId, onDelete, onCollaborate }) {
  const navigate = useNavigate();
  const like = useLike(post);
  const [commentCount, setCommentCount] = useState(post.commentCount ?? 0);
  const [showComments, setShowComments] = useState(false);

  const authorName = post.fullName || 'Developer';
  const authorUsername = post.username || 'developer';
  const isOwner = String(post.userId) === String(currentUserId);

  // Buttons inside the card must not trigger the card's own "open post" click
  const stop = (fn) => (event) => {
    event.stopPropagation();
    fn?.();
  };

  const openProfile = () => navigate(`/profile/${post.userId}`);
  const comingNext = (feature) => () => alert(`${feature} feature is coming next!`);

  return (
    <div
      className="post-card"
      style={{ animationDelay: `${index * 0.05}s` }}
      onClick={() => navigate(`/post/${post.id}`)}
    >
      <div className="post-user">
        <div
          className="user-avatar profile-clickable"
          onClick={stop(openProfile)}
          title="View developer profile"
        >
          👤
        </div>
        <div
          className="user-info profile-clickable"
          onClick={stop(openProfile)}
          title="View developer profile"
        >
          <strong>{authorName}</strong>
          <span>@{authorUsername}</span>
        </div>
      </div>

      <h3 className="post-title">{post.title}</h3>

      <p className="post-description">{post.description || ''}</p>

      {post.imageUrl && (
        <div className="post-image-container">
          <img className="post-image" src={post.imageUrl} alt="Project image" loading="lazy" />
        </div>
      )}

      {post.techStack && <span className="tech">{post.techStack}</span>}

      {post.lookingFor && (
        <p className="looking">
          🤝 Looking for: <strong>{post.lookingFor}</strong>
        </p>
      )}

      {post.repoLink && (
        <a
          className="repo"
          href={post.repoLink}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          🔗 View GitHub Repository
        </a>
      )}

      <div className="post-actions">
        <button
          className={`like-btn${like.liked ? ' liked' : ''}`}
          onClick={stop(like.toggle)}
          disabled={like.busy}
          aria-pressed={like.liked}
        >
          {like.liked ? '❤️ Liked' : '🤍 Like'}
          {like.count > 0 && <span className="btn-count">{like.count}</span>}
        </button>
        <button
          className={`comment-btn${showComments ? ' active' : ''}`}
          onClick={stop(() => setShowComments((open) => !open))}
          aria-expanded={showComments}
        >
          💬 Comment
          {commentCount > 0 && <span className="btn-count">{commentCount}</span>}
        </button>
        <button onClick={stop(comingNext('Share'))}>🔗 Share</button>
        <button onClick={stop(() => onCollaborate(post.id))}>🤝 Collaborate</button>
        {isOwner && (
          <button className="delete-button" onClick={stop(() => onDelete(post.id))}>
            🗑️ Delete
          </button>
        )}
      </div>

      {showComments && (
        // Clicks inside the comment box must not open the post page
        <div className="dc-comments-wrap" onClick={(event) => event.stopPropagation()}>
          <CommentSection
            postId={post.id}
            postOwnerId={post.userId}
            onCountChange={setCommentCount}
          />
        </div>
      )}
    </div>
  );
}
