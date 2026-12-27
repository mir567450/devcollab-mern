import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AuthPage from './pages/AuthPage.jsx';
import HomePage from './pages/HomePage.jsx';
import DevelopersPage from './pages/DevelopersPage.jsx';
import PostPage from './pages/PostPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ChatPage from './pages/ChatPage.jsx';

const guard = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/home" element={guard(<HomePage />)} />
      <Route path="/developers" element={guard(<DevelopersPage />)} />
      <Route path="/post/:postId" element={guard(<PostPage />)} />
      <Route path="/profile" element={guard(<ProfilePage />)} />
      <Route path="/profile/:userId" element={guard(<ProfilePage />)} />
      <Route path="/chat/:userId" element={guard(<ChatPage />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
