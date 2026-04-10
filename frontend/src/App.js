import React, { createContext, useState, useContext, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// Import pages
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import DocumentViewer from './pages/DocumentViewer';
import QuizPage from './pages/QuizPage';
import ProblemSolver from './pages/ProblemSolver';
import ProgressTracker from './pages/ProgressTracker';
import { Toaster } from './components/ui/sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#030712]">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={user ? <Navigate to={user.role === 'teacher' ? '/teacher' : '/student'} /> : <LandingPage />} />
          <Route path="/auth/:role" element={!user ? <AuthPage /> : <Navigate to={user.role === 'teacher' ? '/teacher' : '/student'} />} />
          <Route path="/student" element={user && user.role === 'student' ? <StudentDashboard /> : <Navigate to="/" />} />
          <Route path="/teacher" element={user && user.role === 'teacher' ? <TeacherDashboard /> : <Navigate to="/" />} />
          <Route path="/document/:id" element={user ? <DocumentViewer /> : <Navigate to="/" />} />
          <Route path="/quiz/:id" element={user ? <QuizPage /> : <Navigate to="/" />} />
          <Route path="/solve" element={user ? <ProblemSolver /> : <Navigate to="/" />} />
          <Route path="/progress/:studentId" element={user ? <ProgressTracker /> : <Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </AuthContext.Provider>
  );
}

export default App;