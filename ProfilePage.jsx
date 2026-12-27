import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePageStyles from '../hooks/usePageStyles.js';
import { createAvatar, formatDate, splitList } from '../utils/format.js';
import profileCss from '../styles/profile.css?inline';

const EMPTY_FORM = { fullName: '', bio: '', techStack: '', githubLink: '' };

export default function ProfilePage() {
  usePageStyles(profileCss);

  const { userId: routeUserId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout, refreshUser } = useAuth();

  // /profile with no id shows your own profile
  const profileUserId = routeUserId || currentUser.id;
  const isOwnProfile = String(profileUserId) === String(currentUser.id);

  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [posts, setPosts] = useState(null); // null = loading
  const [postsError, setPostsError] = useState(false);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [message, setMessage] = useState('');

  const editRef = useRef(null);
  const fileInputRef = useRef(null);
  const closeTimer = useRef(null);

  const loadProfile = useCallback(async () => {
    try {
      setProfile(await api.get(`/api/profile/${profileUserId}`));
      setProfileError('');
    } catch (error) {
      console.error(error);
      setProfile(null);
      setProfileError(error.status === 404 ? 'Profile not found.' : 'Unable to load profile.');
      return;
    }

    try {
      setPosts(await api.get(`/api/profile/${profileUserId}/posts`));
      setPostsError(false);
    } catch (error) {
      console.error(error);
      setPostsError(true);
      setPosts([]);
    }
  }, [profileUserId]);

  useEffect(() => {
    setEditing(false);
    setProfile(null);
    setPosts(null);
    loadProfile();
  }, [loadProfile]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  useEffect(() => {
    if (editing) editRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [editing]);

  function showEditForm() {
    if (!isOwnProfile || !profile) {
      alert('You can only edit your own profile.');
      return;
    }
    setForm({
      fullName: profile.fullName || '',
      bio: profile.bio || '',
      techStack: profile.techStack || '',
      githubLink: profile.githubLink || '',
    });
    setImageFile(null);
    setPreviewUrl('');
    setMessage('');
    setEditing(true);
  }

  function hideEditForm() {
    setEditing(false);
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    setImageFile(file || null);
    setPreviewUrl(file ? URL.createObjectURL(file) : '');
  }

  async function handleSave(event) {
    event.preventDefault();
    setMessage('Saving profile...');

    const formData = new FormData();
    formData.append('fullName', form.fullName);
    formData.append('bio', form.bio);
    formData.append('techStack', form.techStack);
    formData.append('githubLink', form.githubLink);
    if (imageFile) formData.append('profileImage', imageFile);

    try {
      await api.putForm('/api/profile/me', formData);
      setMessage('Profile updated successfully!');
      await Promise.all([loadProfile(), refreshUser()]);
      closeTimer.current = setTimeout(() => {
        hideEditForm();
        setMessage('');
      }, 800);
    } catch (error) {
      console.error(error);
      setMessage(error.message || 'Unable to update profile.');
    }
  }

  async function handleLogout(event) {
    event.preventDefault();
    await logout();
    navigate('/');
  }

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const skills = profile ? splitList(profile.techStack) : [];
  const shownPreview = previewUrl || profile?.profileImage || '';

  function renderPosts() {
    if (profileError) return <p>{profileError}</p>;
    if (posts === null) return <p className="loading">Loading posts...</p>;
    if (postsError) return <p>Unable to load posts.</p>;

    if (posts.length === 0) {
      return (
        <div className="no-posts">
          <div className="no-post-icon">📭</div>
          <h3>No posts yet</h3>
          <p>This developer hasn't published any posts.</p>
        </div>
      );
    }

    return posts.map((post) => {
      const open = () => navigate(`/post/${post.id}`);
      return (
        <article
          className="profile-post-card"
          key={post.id}
          role="button"
          tabIndex={0}
          title="Open this post"
          onClick={open}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              open();
            }
          }}
        >
          {post.imageUrl ? (
            <div className="profile-post-image-wrapper">
              <img
                className="profile-post-image"
                src={post.imageUrl}
                alt="Project image"
                loading="lazy"
              />
            </div>
          ) : (
            <div className="profile-post-no-image">💻</div>
          )}

          <div className="profile-post-content">
            <h3 className="profile-post-title">{post.title}</h3>
            <p className="profile-post-description">{post.description || ''}</p>

            {post.techStack && <div className="profile-post-tech">{post.techStack}</div>}

            {post.lookingFor && (
              <p className="profile-post-looking">
                🤝 Looking for: <strong>{post.lookingFor}</strong>
              </p>
            )}

            <div className="profile-post-footer">
              <span>{formatDate(post.createdAt)}</span>
              <span className="profile-post-stats" title="Likes and comments">
                ❤️ {post.likeCount ?? 0} · 💬 {post.commentCount ?? 0}
              </span>
              {post.repoLink && (
                <a
                  className="profile-post-repo"
                  href={post.repoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  🔗 GitHub
                </a>
              )}
            </div>
          </div>
        </article>
      );
    });
  }

  return (
    <>
      <header className="navbar">
        <div className="logo">DevCollab</div>
        <nav className="nav-links">
          <Link to="/home">Home</Link>
          <Link to="/developers">Developers</Link>
          <Link to={`/profile/${currentUser.id}`}>Profile</Link>
          <a href="#logout" onClick={handleLogout}>
            Logout
          </a>
        </nav>
      </header>

      <main className="profile-container">
        {/* PROFILE HEADER */}
        <section className="profile-card">
          <div className="profile-top">
            <div className="profile-avatar">
              <img
                id="profileImage"
                src={
                  profile
                    ? profile.profileImage ||
                      createAvatar(profile.fullName || profile.username || 'D')
                    : createAvatar('D')
                }
                alt="Profile Picture"
              />
            </div>

            <div className="profile-main-info">
              <h1>{profile?.fullName || 'Developer'}</h1>
              <p>@{profile?.username || 'developer'}</p>
              <p className="profile-bio">{profile?.bio || 'No bio added yet.'}</p>

              {isOwnProfile && profile && (
                <button
                  className="edit-button"
                  style={{ display: 'inline-block' }}
                  onClick={showEditForm}
                >
                  ✏️ Edit Profile
                </button>
              )}
            </div>
          </div>

          {/* STATS */}
          <div className="profile-stats">
            <div className="stat">
              <strong>{posts ? posts.length : 0}</strong>
              <span>Posts</span>
            </div>
            <div className="stat">
              <strong>{posts ? posts.reduce((sum, p) => sum + (p.likeCount ?? 0), 0) : 0}</strong>
              <span>Likes</span>
            </div>
          </div>

          {/* EXTRA INFORMATION */}
          <div className="profile-details">
            {profile?.githubLink && (
              <div className="detail-item" style={{ display: 'flex' }}>
                <strong>GitHub</strong>
                <a href={profile.githubLink} target="_blank" rel="noopener noreferrer">
                  View GitHub
                </a>
              </div>
            )}

            <div className="detail-item">
              <strong>Skills</strong>
              <div className="skills">
                {skills.length > 0 ? (
                  skills.map((skill) => (
                    <span className="skill-tag" key={skill}>
                      {skill}
                    </span>
                  ))
                ) : (
                  <span>No skills added</span>
                )}
              </div>
            </div>

            <div className="detail-item">
              <strong>Member Since</strong>
              <span>{profile ? formatDate(profile.createdAt) : '-'}</span>
            </div>
          </div>
        </section>

        {/* PROFILE POSTS */}
        <section className="posts-section">
          <div className="section-title-row">
            <h2>Projects &amp; Posts</h2>
            <span className="post-hint">Click a post to open it</span>
          </div>

          <div id="profilePosts" className="profile-posts">
            {renderPosts()}
          </div>
        </section>

        {/* EDIT PROFILE */}
        {editing && (
          <section className="edit-profile-section" style={{ display: 'block' }} ref={editRef}>
            <div className="edit-card">
              <h2>Edit Profile</h2>

              <form id="editProfileForm" onSubmit={handleSave}>
                <label htmlFor="editFullName">Full Name</label>
                <input
                  type="text"
                  id="editFullName"
                  value={form.fullName}
                  onChange={update('fullName')}
                  required
                />

                <label htmlFor="editBio">Bio</label>
                <textarea
                  id="editBio"
                  rows="4"
                  placeholder="Tell developers about yourself"
                  value={form.bio}
                  onChange={update('bio')}
                ></textarea>

                <label htmlFor="editTechStack">Tech Stack</label>
                <input
                  type="text"
                  id="editTechStack"
                  placeholder="React, Node.js, MongoDB"
                  value={form.techStack}
                  onChange={update('techStack')}
                />

                <label htmlFor="editGithubLink">GitHub Link</label>
                <input
                  type="url"
                  id="editGithubLink"
                  placeholder="https://github.com/username"
                  value={form.githubLink}
                  onChange={update('githubLink')}
                />

                <label htmlFor="editProfileImage">Profile Image</label>
                <input
                  type="file"
                  id="editProfileImage"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                />
                <p className="image-help">JPG, JPEG, PNG, GIF or WEBP. Maximum 5 MB.</p>

                {shownPreview && (
                  <div className="profile-image-preview-container" style={{ display: 'block' }}>
                    <img id="profileImagePreview" src={shownPreview} alt="Profile Preview" />
                  </div>
                )}

                <div className="edit-buttons">
                  <button type="submit" className="save-button">
                    💾 Save Changes
                  </button>
                  <button type="button" className="cancel-button" onClick={hideEditForm}>
                    Cancel
                  </button>
                </div>

                <p className="edit-message">{message}</p>
              </form>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
