import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Bots } from './pages/Bots';
import { CreateBot } from './pages/CreateBot';
import { MT5Accounts } from './pages/MT5Accounts';
import { Backtest } from './pages/Backtest';
import { Monitor } from './pages/Monitor';
import { Profile } from './pages/Profile';
import { BotDetail } from './pages/BotDetail';
import { Admin } from './pages/Admin';
import { MLComingSoon } from './pages/MLComingSoon';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/bots"
            element={
              <ProtectedRoute>
                <Layout>
                  <Bots />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/bots/new"
            element={
              <ProtectedRoute>
                <Layout>
                  <CreateBot />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/bots/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <BotDetail />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/mt5-accounts"
            element={
              <ProtectedRoute>
                <Layout>
                  <MT5Accounts />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/backtest"
            element={
              <ProtectedRoute>
                <Layout>
                  <Backtest />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/monitor"
            element={
              <ProtectedRoute>
                <Layout>
                  <Monitor />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Layout>
                  <Profile />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/ml-dashboard"
            element={
              <ProtectedRoute>
                <MLComingSoon />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
