// frontend/src/App.tsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';

// Komponen Proteksi Route (Mencegah Admin masuk dashboard jika belum login)
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');

  if (!token) {
    // Jika tidak ada token terdeteksi di browser, tendang kembali ke login
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Rute Otentikasi Utama */}
        <Route path="/login" element={<Login />} />

        {/* Rute Dashboard Terproteksi Keamanan Token */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />

        {/* Jalur Pintas (Fallback Redirect): Jika mengetik alamat ngawur, arahkan ke login/dashboard */}
        <Route 
          path="*" 
          element={
            localStorage.getItem('token') ? 
            <Navigate to="/dashboard" replace /> : 
            <Navigate to="/login" replace />
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;