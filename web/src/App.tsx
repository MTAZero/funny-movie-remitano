import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { NotifyProvider } from './notify/NotifyContext';
import { VideosRefreshProvider } from './videos/VideosRefreshContext';
import { Shell } from './components/Shell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SharePage } from './pages/SharePage';
import './App.css';

export default function App() {
  return (
    <AuthProvider>
      <NotifyProvider>
        <VideosRefreshProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Shell />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/share"
                  element={
                    <ProtectedRoute>
                      <SharePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </VideosRefreshProvider>
      </NotifyProvider>
    </AuthProvider>
  );
}
