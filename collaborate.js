import { api } from '../api.js';

/** Asks for a message, then sends a collaboration request for the post. Returns true if sent. */
export async function sendCollaborationRequest(postId) {
  const message = window.prompt(
    'Send a collaboration message:',
    'Hi! I am interested in collaborating on your project.'
  );
  if (message === null) return false;

  try {
    await api.post(`/api/posts/${postId}/collaborate`, { message });
    alert('🤝 Collaboration request sent successfully!');
    return true;
  } catch (error) {
    alert(error.message || 'Unable to send collaboration request.');
    return false;
  }
}
