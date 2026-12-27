import { useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';

const EMPTY = { title: '', description: '', techStack: '', lookingFor: '', repoLink: '' };

export default function CreatePostForm({ onPublished }) {
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [message, setMessage] = useState('');
  const fileInput = useRef(null);
  const clearTimer = useRef(null);

  // Free the temporary preview URL + pending timer
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  useEffect(() => () => clearTimeout(clearTimer.current), []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) {
      setImage(null);
      setPreview('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      event.target.value = '';
      setImage(null);
      setPreview('');
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('Publishing your project...');

    const formData = new FormData();
    formData.append('title', form.title.trim());
    formData.append('description', form.description.trim());
    formData.append('techStack', form.techStack.trim());
    formData.append('repoLink', form.repoLink.trim());
    formData.append('lookingFor', form.lookingFor.trim());
    if (image) formData.append('image', image);

    try {
      await api.postForm('/api/posts', formData);
      setMessage('Project published successfully! 🚀');
      setForm(EMPTY);
      setImage(null);
      setPreview('');
      if (fileInput.current) fileInput.current.value = '';
      await onPublished();
      clearTimer.current = setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage(error.message || 'Unable to publish project.');
    }
  }

  return (
    <section id="createPost" className="create-post-section">
      <div className="section-label">
        <span className="section-icon">✦</span>
        SHARE YOUR WORK
      </div>

      <div className="create-post-card">
        <div className="create-post-heading">
          <div>
            <h2>What are you building?</h2>
            <p>Share your project with the developer community.</p>
          </div>
          <div className="create-icon">🚀</div>
        </div>

        <form id="postForm" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Project Title</label>
            <input
              id="title"
              type="text"
              placeholder="e.g. AI Study Assistant"
              maxLength={150}
              value={form.title}
              onChange={update('title')}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              placeholder="Tell developers what you are building..."
              value={form.description}
              onChange={update('description')}
              required
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="techStack">Tech Stack</label>
              <input
                id="techStack"
                type="text"
                placeholder="React, Node.js, MongoDB"
                value={form.techStack}
                onChange={update('techStack')}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lookingFor">Looking For</label>
              <input
                id="lookingFor"
                type="text"
                placeholder="React Developer"
                value={form.lookingFor}
                onChange={update('lookingFor')}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="repoLink">Repository</label>
            <input
              id="repoLink"
              type="url"
              placeholder="https://github.com/username/project"
              value={form.repoLink}
              onChange={update('repoLink')}
            />
          </div>

          <div className="form-group">
            <label>Project Image</label>
            <label htmlFor="image" className="image-upload">
              <span className="upload-icon">📷</span>
              <span>
                <strong>Add project image</strong>
                <small>Click to choose an image</small>
              </span>
              <span className="upload-arrow">+</span>
            </label>
            <input
              id="image"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              ref={fileInput}
              onChange={handleImageChange}
              hidden
            />
            <img
              id="imagePreview"
              className="image-preview"
              style={{ display: preview ? 'block' : 'none' }}
              src={preview || undefined}
              alt="Selected image preview"
            />
          </div>

          <div className="publish-row">
            <p id="postMessage">{message}</p>
            <button type="submit" className="publish-button">
              <span>🚀</span>
              Publish Project
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
