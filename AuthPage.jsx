import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePageStyles from '../hooks/usePageStyles.js';
import authCss from '../styles/style.css?inline';

const EMPTY_REGISTER = { fullName: '', username: '', email: '', password: '' };

export default function AuthPage() {
  usePageStyles(authCss);

  const navigate = useNavigate();
  const { login } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register'

  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginMessage, setLoginMessage] = useState('');

  const [registerForm, setRegisterForm] = useState(EMPTY_REGISTER);
  const [registerMessage, setRegisterMessage] = useState('');

  // Keep track of pending timeouts so we never update state after unmounting
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  async function handleLogin(event) {
    event.preventDefault();
    setLoginMessage('Logging in...');

    try {
      await login(loginForm.username, loginForm.password);
      setLoginMessage('Login successful! 🎉');
      later(() => navigate('/home'), 500);
    } catch (error) {
      console.error(error);
      setLoginMessage(error.message);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setRegisterMessage('Creating account...');

    try {
      await api.post('/api/auth/register', registerForm);
      setRegisterMessage('Account created successfully!');
      setRegisterForm(EMPTY_REGISTER);
      later(() => setMode('login'), 1200);
    } catch (error) {
      console.error(error);
      setRegisterMessage(error.message);
    }
  }

  const updateLogin = (field) => (e) => setLoginForm({ ...loginForm, [field]: e.target.value });
  const updateRegister = (field) => (e) =>
    setRegisterForm({ ...registerForm, [field]: e.target.value });

  return (
    <div className="container">
      {/* LEFT SIDE */}
      <div className="welcome-section">
        <div className="logo">
          <span>&lt;/&gt;</span> DevCollab
        </div>

        <h1>
          Build together.
          <br />
          <span>Grow together.</span>
        </h1>

        <p>
          A collaboration platform for developers to share ideas, build projects and connect with
          other developers.
        </p>

        <div className="features">
          <div className="feature">
            <div className="feature-icon">🚀</div>
            <div>
              <h3>Build Projects</h3>
              <p>Find developers and build amazing projects together.</p>
            </div>
          </div>

          <div className="feature">
            <div className="feature-icon">💻</div>
            <div>
              <h3>Share Your Work</h3>
              <p>Post your projects and showcase your skills.</p>
            </div>
          </div>

          <div className="feature">
            <div className="feature-icon">🤝</div>
            <div>
              <h3>Collaborate</h3>
              <p>Connect with developers who share your interests.</p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="auth-section">
        <div className="auth-card">
          {mode === 'login' ? (
            <div id="loginBox">
              <h2>Welcome back 👋</h2>
              <p className="subtitle">Login to continue to DevCollab</p>

              <form onSubmit={handleLogin}>
                <div className="input-group">
                  <label htmlFor="loginUsername">Username</label>
                  <input
                    type="text"
                    id="loginUsername"
                    placeholder="Enter your username"
                    value={loginForm.username}
                    onChange={updateLogin('username')}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="loginPassword">Password</label>
                  <input
                    type="password"
                    id="loginPassword"
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={updateLogin('password')}
                    required
                  />
                </div>

                <button type="submit" className="main-btn">
                  Login
                </button>
              </form>

              <p id="loginMessage" className="message">
                {loginMessage}
              </p>

              <div className="switch">
                Don't have an account?{' '}
                <button type="button" onClick={() => setMode('register')}>
                  Create account
                </button>
              </div>
            </div>
          ) : (
            <div id="registerBox">
              <h2>Join DevCollab 🚀</h2>
              <p className="subtitle">Create your developer account</p>

              <form onSubmit={handleRegister}>
                <div className="input-group">
                  <label htmlFor="fullName">Full Name</label>
                  <input
                    type="text"
                    id="fullName"
                    placeholder="Your full name"
                    value={registerForm.fullName}
                    onChange={updateRegister('fullName')}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="registerUsername">Username</label>
                  <input
                    type="text"
                    id="registerUsername"
                    placeholder="Choose a username"
                    value={registerForm.username}
                    onChange={updateRegister('username')}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="email">Email</label>
                  <input
                    type="email"
                    id="email"
                    placeholder="you@example.com"
                    value={registerForm.email}
                    onChange={updateRegister('email')}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="registerPassword">Password</label>
                  <input
                    type="password"
                    id="registerPassword"
                    placeholder="Create a password (min. 6 characters)"
                    value={registerForm.password}
                    onChange={updateRegister('password')}
                    minLength={6}
                    required
                  />
                </div>

                <button type="submit" className="main-btn">
                  Create Account
                </button>
              </form>

              <p id="registerMessage" className="message">
                {registerMessage}
              </p>

              <div className="switch">
                Already have an account?{' '}
                <button type="button" onClick={() => setMode('login')}>
                  Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
