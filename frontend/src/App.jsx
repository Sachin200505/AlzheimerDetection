import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './pages/Dashboard';
import Predict from './pages/Predict';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import Settings from './pages/Settings';
import Layout from './components/Layout';

import './index.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // Removed automatic authentication on mount to ensure user always starts at login
  useEffect(() => {
    // We only load user data if it exists, but we don't force 'isAuthenticated' to true
    // the user must physically log in to start a session as requested
    /* 
    const token = localStorage.getItem('auth_token');
    if (token) {
      setIsAuthenticated(true);
      setUser(JSON.parse(localStorage.getItem('user')));
    }
    */
  }, []);

  const handleLogin = (data) => {
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setIsAuthenticated(true);
    setUser(data.user);
  };

  const handleUserUpdate = (updatedUser) => {
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
  };

  // ══ AUTO-LOGOUT INACTIVITY TIMER (2 MINUTES) ══
  useEffect(() => {
    let timeoutId;

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (isAuthenticated) {
        timeoutId = setTimeout(() => {
          handleLogout();
        }, 120000); // 2 minutes = 120,000ms
      }
    };

    const activities = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];

    if (isAuthenticated) {
      resetTimer();
      activities.forEach(e => window.addEventListener(e, resetTimer));
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      activities.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [isAuthenticated]);

  return (
    <Router>
      <div className="app-container">
        <Routes>
          {/* Public Route */}
          <Route
            path="/login"
            element={!isAuthenticated ? <Login onLogin={handleLogin} /> : <Navigate to="/dashboard" />}
          />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              isAuthenticated ? (
                <Layout user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate}>
                  <Dashboard />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/predict"
            element={
              isAuthenticated ? (
                <Layout user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate}>
                  <Predict />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/patients"
            element={
              isAuthenticated ? (
                <Layout user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate}>
                  <Patients />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/patients/:id"
            element={
              isAuthenticated ? (
                <Layout user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate}>
                  <PatientDetail />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/settings"
            element={
              isAuthenticated ? (
                <Layout user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate}>
                  <Settings user={user} onUpdate={handleUserUpdate} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />

          {/* Fallback */}
          <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
