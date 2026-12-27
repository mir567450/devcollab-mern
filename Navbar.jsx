import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './home/NotificationBell.jsx';

/** Top bar shared by Home and Developers (uses the dark home.css styles). */
export default function Navbar({ active, notifications }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const linkClass = (name) => `nav-link${active === name ? ' active' : ''}`;

  return (
    <nav className="navbar">
      <div className="logo" onClick={() => navigate('/home')}>
        <span className="logo-symbol">&lt;/&gt;</span>
        <span>DevCollab</span>
      </div>

      <div className="nav-links">
        <Link to="/home" className={linkClass('home')}>
          Home
        </Link>
        <Link to="/developers" className={linkClass('developers')}>
          Developers
        </Link>

        <NotificationBell notifications={notifications} />

        <Link to={`/profile/${user.id}`} className={linkClass('profile')}>
          Profile
        </Link>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </nav>
  );
}
