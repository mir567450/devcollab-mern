import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import usePageStyles from '../hooks/usePageStyles.js';
import useLike from '../hooks/useLike.js';
import CommentSection from '../components/social/CommentSection.jsx';
import { sendCollaborationRequest } from '../utils/collaborate.js';
import { formatDate, getInitials, splitList } from '../utils/format.js';
import postCss from '../styles/post.css?inline';
import socialCss from '../styles/social.css?inline';

// The like button needs the loaded post, so it lives in its own small component
function LikeButton({ post }) {
  const like = useLike(post);
  return (
    <button
      className={`action-button like-button${like.liked ? ' liked' : ''}`}
      onClick={like.toggle}
      disabled={like.busy}
      aria-pressed={like.liked}
    >
      {like.liked ? '❤️ Liked' : '🤍 Like'}
      {like.count > 0 && <span className="btn-count">{like.count}</span>}
    </button>
  );
}

export default function PostPage() {
  usePageStyles(postCss);
  usePageStyles(socialCss);

  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    api
      .get(`/api/posts/${postId}`)
      .then((data) => {
        if (cancelled) return;
        setPost(data);
        setStatus('ready');
      })
      .catch((error) => {
        console.error('Error loading post:', error);
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/home');
  };

  const chatWithUser = () =>
    navigate(`/chat/${post.userId}?username=${encodeURIComponent(post.username || '')}`);

  const technologies = post ? splitList(post.techStack) : [];

  return (
    <>
      <header className="post-header">
        <button className="back-button" onClick={goBack}>
          ←
        </button>
        <h2>Post</h2>
        <div className="header-space"></div>
      </header>

      <main className="post-page">
        {status === 'loading' && <div className="loading-post">Loading post...</div>}

        {status === 'error' && (
          <div className="error-post">
            <h2>Post not found</h2>
            <p>This post may have been deleted or does not exist.</p>
            <button onClick={goBack} className="back-home-button">
              Go Back
            </button>
          </div>
        )}

        {status === 'ready' && post && (
          <div className="post-container">
            {/* POST IMAGE */}
            <div className="post-image-section">
              {post.imageUrl ? (
                <img src={post.imageUrl} alt="Post image" />
              ) : (
                <div className="post-no-image">💻</div>
              )}
            </div>

            {/* POST INFORMATION */}
            <div className="post-content">
              <div className="post-author">
                <div className="author-avatar">
                  {post.profileImage ? (
                    <img src={post.profileImage} alt="Profile" />
                  ) : (
                    getInitials(post.fullName)
                  )}
                </div>
                <div className="author-info">
                  <div className="author-name">{post.fullName || 'Unknown Developer'}</div>
                  <div className="author-username">
                    {post.username ? `@${post.username}` : '@unknown'}
                  </div>
                </div>
              </div>

              <h1 className="post-title">{post.title || 'Untitled Post'}</h1>

              {post.description && <p className="post-description">{post.description}</p>}

              <div className="post-section">
                <h3>Tech Stack</h3>
                <div className="tech-container">
                  {technologies.length > 0 ? (
                    technologies.map((tech) => (
                      <span className="tech-tag" key={tech}>
                        {tech}
                      </span>
                    ))
                  ) : (
                    <span className="tech-tag">Not specified</span>
                  )}
                </div>
              </div>

              {post.lookingFor && (
                <div className="post-section">
                  <h3>Looking For</h3>
                  <div className="looking-for-box">{post.lookingFor}</div>
                </div>
              )}

              {post.repoLink && (
                <div className="post-section">
                  <h3>Repository</h3>
                  <a
                    className="repo-button"
                    href={post.repoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View GitHub Repository
                  </a>
                </div>
              )}

              <div className="post-date">
                <span>Posted on:</span>{' '}
                <span>{formatDate(post.createdAt, { locale: 'en-IN', fallback: 'Unknown date' })}</span>
              </div>

              <div className="post-actions">
                <LikeButton post={post} />
                <button
                  className="action-button collaborate-button"
                  onClick={() => sendCollaborationRequest(post.id)}
                >
                  🤝 Collaborate
                </button>
                <button className="action-button chat-button" onClick={chatWithUser}>
                  💬 Chat
                </button>
              </div>

              <CommentSection postId={post.id} postOwnerId={post.userId} theme="light" />
            </div>
          </div>
        )}
      </main>
    </>
  );
}
