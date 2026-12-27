import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePageStyles from '../hooks/usePageStyles.js';
import useNotifications from '../hooks/useNotifications.js';
import { sendCollaborationRequest } from '../utils/collaborate.js';
import Navbar from '../components/Navbar.jsx';
import CreatePostForm from '../components/home/CreatePostForm.jsx';
import PostCard from '../components/home/PostCard.jsx';
import homeCss from '../styles/home.css?inline';
import socialCss from '../styles/social.css?inline';

export default function HomePage() {
  usePageStyles(homeCss);
  usePageStyles(socialCss);

  const { user } = useAuth();
  const notifications = useNotifications();

  const [posts, setPosts] = useState(null); // null while loading
  const [feedError, setFeedError] = useState(false);

  const loadPosts = useCallback(async () => {
    setPosts(null);
    setFeedError(false);
    try {
      setPosts(await api.get('/api/posts'));
    } catch (error) {
      console.error(error);
      setFeedError(true);
      setPosts([]);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  async function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await api.del(`/api/posts/${id}`);
      alert('Post deleted successfully.');
      loadPosts();
    } catch (error) {
      alert(error.message || 'Unable to delete the post.');
    }
  }

  async function handleCollaborate(postId) {
    const sent = await sendCollaborationRequest(postId);
    if (sent) notifications.reload();
  }

  function renderFeed() {
    if (posts === null) {
      return (
        <div className="feed-loading">
          <div className="loading-spinner"></div>
          <p>Loading developer projects...</p>
        </div>
      );
    }
    if (feedError) return <p>Unable to load posts.</p>;
    if (posts.length === 0) {
      return <p>No projects yet. Be the first developer to share one! 🚀</p>;
    }
    return posts.map((post, index) => (
      <PostCard
        key={post.id}
        post={post}
        index={index}
        currentUserId={user.id}
        onDelete={handleDelete}
        onCollaborate={handleCollaborate}
      />
    ));
  }

  return (
    <>
      {/* AMBIENT BACKGROUND */}
      <div className="ambient-background">
        <div className="glow glow-one"></div>
        <div className="glow glow-two"></div>
        <div className="glow glow-three"></div>
      </div>

      <Navbar active="home" notifications={notifications} />

      <main>
        {/* HERO */}
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-badge">
              <span className="status-dot"></span>
              Developer community for builders
            </div>

            <h1>
              Build. <span className="gradient-text">Connect.</span>
              <br />
              Collaborate.
            </h1>

            <p className="hero-description">
              Share your projects, discover talented developers, and find the right people to
              build amazing things together.
            </p>

            <div className="hero-actions">
              <Link to="/developers" className="hero-primary-button">
                👨‍💻 Explore Developers
                <span>→</span>
              </Link>
              <a href="#createPost" className="hero-secondary-button">
                🚀 Share a Project
              </a>
            </div>

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>DEV</strong>
                <span>Community</span>
              </div>
              <div className="hero-stat-divider"></div>
              <div className="hero-stat">
                <strong>BUILD</strong>
                <span>Projects</span>
              </div>
              <div className="hero-stat-divider"></div>
              <div className="hero-stat">
                <strong>COLLAB</strong>
                <span>Together</span>
              </div>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="hero-visual">
            <div className="code-window">
              <div className="window-header">
                <div className="window-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <span className="window-title">devcollab.js</span>
              </div>

              <div className="code-content">
                <div>
                  <span className="code-purple">export</span>{' '}
                  <span className="code-blue">class</span>{' '}
                  <span className="code-white">DevCollab</span>{' '}
                  <span className="code-white">{'{'}</span>
                </div>
                <div className="code-indent">
                  <span className="code-purple">async</span>{' '}
                  <span className="code-blue">buildTogether</span>{' '}
                  <span className="code-white">() {'{'}</span>
                </div>
                <div className="code-indent-two">
                  <span className="code-green">developers</span>
                  <span className="code-white">.connect();</span>
                </div>
                <div className="code-indent-two">
                  <span className="code-green">projects</span>
                  <span className="code-white">.create();</span>
                </div>
                <div className="code-indent-two">
                  <span className="code-green">ideas</span>
                  <span className="code-white">.becomeReality();</span>
                </div>
                <div className="code-indent">
                  <span className="code-white">{'}'}</span>
                </div>
                <div>
                  <span className="code-white">{'}'}</span>
                  <span className="cursor">_</span>
                </div>
              </div>
            </div>

            <div className="floating-card floating-card-one">
              <span className="floating-icon">⚡</span>
              <div>
                <strong>Build Faster</strong>
                <small>With the right team</small>
              </div>
            </div>

            <div className="floating-card floating-card-two">
              <span className="floating-icon">🤝</span>
              <div>
                <strong>Find Developers</strong>
                <small>Collaborate &amp; grow</small>
              </div>
            </div>
          </div>
        </section>

        {/* CREATE POST */}
        <CreatePostForm onPublished={loadPosts} />

        {/* FEED */}
        <section className="feed-section">
          <div className="feed-header">
            <div>
              <div className="section-label">
                <span className="section-icon">◈</span>
                COMMUNITY
              </div>
              <h2>Developer Feed</h2>
              <p>See what developers are building.</p>
            </div>

            <button className="refresh-feed-button" onClick={loadPosts}>
              <span>↻</span>
              Refresh
            </button>
          </div>

          <div id="feed">{renderFeed()}</div>
        </section>
      </main>
    </>
  );
}
