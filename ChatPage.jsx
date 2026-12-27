import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePageStyles from '../hooks/usePageStyles.js';
import { formatTime } from '../utils/format.js';
import chatCss from '../styles/chat.css?inline';

export default function ChatPage() {
  usePageStyles(chatCss);

  const { userId: targetId } = useParams();
  const [searchParams] = useSearchParams();
  const targetUsername = searchParams.get('username') || 'Developer';

  const navigate = useNavigate();
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  // 'loading' | 'ready' | 'error'
  const [chat, setChat] = useState({ status: 'loading', error: '' });
  const [connection, setConnection] = useState('Connecting...');
  const [input, setInput] = useState('');

  const socketRef = useRef(null);
  const messagesRef = useRef(null);

  const chattingWithSelf = String(user.id) === String(targetId);

  const markAsRead = useCallback(async () => {
    try {
      await api.put(`/api/chat/${targetId}/read`);
    } catch (error) {
      console.error('Unable to mark messages as read:', error);
    }
  }, [targetId]);

  // 1) Load the conversation history
  useEffect(() => {
    if (chattingWithSelf) {
      setChat({ status: 'error', error: 'You cannot chat with yourself.' });
      setConnection('Chat unavailable');
      return;
    }

    let cancelled = false;
    setChat({ status: 'loading', error: '' });
    setMessages([]);

    api
      .get(`/api/chat/${targetId}`)
      .then((history) => {
        if (cancelled) return;
        setMessages(history);
        setChat({ status: 'ready', error: '' });
        markAsRead();
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Failed to load messages:', error);
        setChat({ status: 'error', error: error.message || 'Unable to load chat messages.' });
        setConnection('Chat unavailable');
      });

    return () => {
      cancelled = true;
    };
  }, [targetId, chattingWithSelf, markAsRead]);

  // 2) Real-time connection (only once the chat is allowed)
  useEffect(() => {
    if (chat.status !== 'ready') return;

    const socket = io({ withCredentials: true });
    socketRef.current = socket;

    socket.on('connect', () => setConnection('Connected'));
    socket.on('disconnect', () => setConnection('Disconnected — reconnecting...'));
    socket.on('connect_error', () => setConnection('Connection error'));

    socket.on('chat.message', (message) => {
      const senderId = String(message.senderId);
      const receiverId = String(message.receiverId);
      const me = String(user.id);
      const other = String(targetId);

      // Only show messages that belong to the conversation that is open
      const belongsHere =
        (senderId === me && receiverId === other) || (senderId === other && receiverId === me);
      if (!belongsHere) return;

      // Ignore duplicates
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));

      if (receiverId === me) markAsRead();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [chat.status, user.id, targetId, markAsRead]);

  // Keep the newest message in view
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, chat.status]);

  function sendMessage() {
    const content = input.trim();
    if (!content) return;

    const socket = socketRef.current;
    if (!socket || !socket.connected) {
      alert('Chat is not connected. Please wait.');
      return;
    }

    socket.emit('chat.send', { receiverId: targetId, content }, (result) => {
      if (result && !result.ok) alert(result.error || 'Unable to send message.');
    });
    setInput('');
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  const goBack = () => navigate(-1);
  const disabled = chat.status === 'error';

  function renderMessages() {
    if (chat.status === 'error') {
      return (
        <div className="welcome-message">
          <div className="welcome-icon">⚠️</div>
          <h3>Chat unavailable</h3>
          <p>{chat.error}</p>
        </div>
      );
    }
    if (chat.status === 'loading') {
      return (
        <div className="welcome-message">
          <div className="welcome-icon">💬</div>
          <h3>Start your conversation</h3>
          <p>You can chat here because your collaboration has been accepted.</p>
        </div>
      );
    }
    if (messages.length === 0) {
      return (
        <div className="welcome-message">
          <div className="welcome-icon">💬</div>
          <h3>Start your conversation</h3>
          <p>Send a message to start chatting with this developer.</p>
        </div>
      );
    }

    return messages.map((message) => {
      const isSent = String(message.senderId) === String(user.id);
      return (
        <div className={`message ${isSent ? 'sent' : 'received'}`} key={message.id}>
          <div className="message-bubble">
            <div>{message.content}</div>
            <span className="message-time">{formatTime(message.sentAt)}</span>
          </div>
        </div>
      );
    });
  }

  return (
    <>
      <header className="chat-header">
        <div className="header-left">
          <button className="back-button" onClick={goBack}>
            ←
          </button>
          <div className="chat-user-info">
            <div className="user-avatar">{targetUsername.charAt(0).toUpperCase()}</div>
            <div>
              <h2>{targetUsername}</h2>
              <p id="connectionStatus" style={{ color: connection === 'Connected' ? '#22a06b' : '#888' }}>
                {connection}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="chat-container">
        <div className="chat-messages" ref={messagesRef}>
          {renderMessages()}
        </div>

        <div className="message-input-area">
          <input
            type="text"
            id="messageInput"
            placeholder="Write a message..."
            maxLength={2000}
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
          />
          <button id="sendButton" onClick={sendMessage} disabled={disabled}>
            Send
          </button>
        </div>
      </main>
    </>
  );
}
