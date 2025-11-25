import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth } from './firebase'; 
import { signInWithEmailAndPassword } from "firebase/auth";
import Logo from './Logo.svg'; 

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ message: 'Logging in...', type: '' });

    try {
      await signInWithEmailAndPassword(auth, email, password);
      setStatus({ message: 'Login Successful!', type: 'success' });
      navigate('/app'); 
    } catch (error) {
      console.error("Error logging in:", error);
      if (error.code === 'auth/invalid-credential') {
        setStatus({ message: 'Invalid email or password.', type: 'error' });
      } else {
        setStatus({ message: error.message, type: 'error' });
      }
    }
    setLoading(false);
  };

  return (
    <div className="login-container">
      <Link to="/" className="header-logo" style={{ marginBottom: '2rem' }}>
        <img src={Logo} style={{ height: '35px', width: 'auto' }} alt="SafeHer Logo" />
      </Link>
      
      <form className="auth-form" onSubmit={handleLogin}>
        <h1 className="title" style={{ fontSize: '1.8rem' }}>Welcome Back</h1>
        
        <h2>Email</h2>
        <input
          type="email"
          className="app-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          required
        />
        
        <h2>Password</h2>
        <input
          type="password"
          className="app-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          required
        />

        <button className="app-button primary-button" type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Log In'}
        </button>
        
        <p className={`status-message ${status.type === 'success' ? 'success' : status.type === 'error' ? 'error' : ''}`}>
          {status.message}
        </p>

        <Link to="/signup" className="text-link">
          Don't have an account? Sign Up
        </Link>
      </form>
    </div>
  );
}

export default Login;