import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';

function Name({ fullName, username, fallback = 'Developer' }) {
  return (
    <>
      <strong>{fullName || username || fallback}</strong>
      {username ? <span> (@{username})</span> : null}
    </>
  );
}

export default function NotificationBell({ notifications }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { status, received, completedSent, count, reload } = notifications;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) reload();
  }

  const openChat = (userId, username) =>
    navigate(`/chat/${userId}?username=${encodeURIComponent(username || 'Developer')}`);

  async function accept(id) {
    try {
      await api.put(`/api/collaboration/${id}/accept`);
      alert('🤝 Collaboration request accepted!');
      reload();
    } catch (error) {
      alert(error.message || 'Unable to accept collaboration request.');
    }
  }

  async function reject(id) {
    if (!window.confirm('Are you sure you want to reject this collaboration request?')) return;
    try {
      await api.put(`/api/collaboration/${id}/reject`);
      alert('Collaboration request rejected.');
      reload();
    } catch (error) {
      alert(error.message || 'Unable to reject collaboration request.');
    }
  }

  function renderBody() {
    if (status === 'error') {
      return <p className="no-notifications">Unable to load notifications.</p>;
    }
    if (status === 'loading') {
      return <p className="no-notifications">No notifications</p>;
    }
    if (received.length === 0 && completedSent.length === 0) {
      return <p className="no-notifications">No notifications yet.</p>;
    }

    return (
      <>
        {received.map((request) => (
          <div className="notification-item" key={`r-${request.id}`}>
            <div>
              🤝 <Name fullName={request.senderFullName} username={request.senderUsername} /> sent
              you a collaboration request.
            </div>
            <div className="notification-message">
              {request.message || 'Interested in collaborating on your project.'}
            </div>
            <span className="notification-status">{request.status}</span>

            {request.status === 'PENDING' && (
              <div className="collaboration-actions">
                <button className="accept-button" onClick={() => accept(request.id)}>
                  ✅ Accept
                </button>
                <button className="reject-button" onClick={() => reject(request.id)}>
                  ❌ Reject
                </button>
              </div>
            )}

            {request.status === 'ACCEPTED' && (
              <div className="collaboration-actions">
                <button
                  className="accept-button"
                  onClick={() => openChat(request.senderId, request.senderUsername)}
                >
                  💬 Chat
                </button>
              </div>
            )}
          </div>
        ))}

        {completedSent.map((request) => (
          <div className="notification-item" key={`s-${request.id}`}>
            <div>
              {request.status === 'ACCEPTED' ? '✅' : '❌'}{' '}
              <Name fullName={request.receiverFullName} username={request.receiverUsername} />{' '}
              {request.status === 'ACCEPTED' ? 'accepted' : 'rejected'} your collaboration request.
            </div>
            <div className="notification-message">
              Your collaboration request status is now <strong>{request.status}</strong>.
            </div>
            <span className="notification-status">{request.status}</span>

            {request.status === 'ACCEPTED' && (
              <div className="collaboration-actions">
                <button
                  className="accept-button"
                  onClick={() => openChat(request.receiverId, request.receiverUsername)}
                >
                  💬 Chat
                </button>
              </div>
            )}
          </div>
        ))}
      </>
    );
  }

  return (
    <div className="notification-wrapper">
      <button className="notification-button" onClick={toggle}>
        <span className="notification-icon">🔔</span>
        <span className="notification-text">Notifications</span>
        <span
          id="notificationCount"
          className="notification-count"
          style={{ display: count > 0 ? 'inline-flex' : 'none' }}
        >
          {count}
        </span>
      </button>

      <div id="notificationPanel" className={`notification-panel${open ? ' show' : ''}`}>
        <div className="notification-header">
          <div>
            <span className="notification-title">Notifications</span>
            <span className="notification-subtitle">Collaboration activity</span>
          </div>
          <button className="refresh-notifications" onClick={reload}>
            ↻ Refresh
          </button>
        </div>

        <div id="notifications">{renderBody()}</div>
      </div>
    </div>
  );
}
