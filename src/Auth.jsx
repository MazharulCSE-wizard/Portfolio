import { useState, useEffect } from "react";

const API_URL = const API_URL = import.meta.env.DEV ? 'http://localhost:3000' : '';

// Secure authentication using backend API
export default function Auth({ onAuthenticated }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Check if already authenticated on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);
  
  const checkAuthStatus = async () => {
    const token = localStorage.getItem("admin_token");
    
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}/api/auth/verify`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        setIsAuthenticated(true);
        onAuthenticated(true);
      } else {
        // Token invalid or expired
        localStorage.removeItem("admin_token");
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem("admin_token");
    } finally {
      setLoading(false);
    }
  };
  
  const handleLogout = async () => {
    const token = localStorage.getItem("admin_token");
    
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    localStorage.removeItem("admin_token");
    setIsAuthenticated(false);
    onAuthenticated(false);
  };
  
  if (loading) {
    return null;
  }
  
  if (isAuthenticated) {
    return (
      <div className="auth-panel">
        <div className="auth-status">
          <span style={{ color: "var(--fire)" }}>● Admin Mode</span>
          <button className="btn-small" onClick={handleLogout}>Logout</button>
        </div>
      </div>
    );
  }
  
  return null;
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    checkAuthStatus();
  }, []);
  
  const checkAuthStatus = async () => {
    const token = localStorage.getItem("admin_token");
    
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}/api/auth/verify`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setIsAuthenticated(response.ok);
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };
  
  const checkAuth = () => {
    return !!localStorage.getItem("admin_token");
  };
  
  return { isAuthenticated, loading, checkAuth };
}

export function LoginPage({ onAuthenticated }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
      });
      
      const data = await response.json();
      
      if (response.ok && data.token) {
        // Store token securely
        localStorage.setItem("admin_token", data.token);
        onAuthenticated(true);
        setError("");
      } else {
        setError(data.error || "Invalid password");
        setPassword("");
      }
    } catch (error) {
      console.error('Login error:', error);
      setError("Cannot connect to server. Make sure the backend is running.");
      setPassword("");
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="login-page">
      <div className="login-box">
        <h2>Admin Access</h2>
        <form onSubmit={handleLogin}>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="login-input"
            autoFocus
            disabled={loading}
          />
          {error && <div className="error-msg">{error}</div>}
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Verifying...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
