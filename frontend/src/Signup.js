import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, database } from './firebase'; 
import { createUserWithEmailAndPassword, sendEmailVerification } from "firebase/auth"; 
import { ref, set } from "firebase/database"; 
import Logo from './Logo.svg';

function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ message: 'Creating account...', type: '' });

    if (phoneNumber.length !== 10) {
      setStatus({ message: 'Please enter a valid 10-digit phone number.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await sendEmailVerification(user);
      
      await set(ref(database, 'users/' + user.uid), {
        email: user.email,
        phone: "+91" + phoneNumber,
        role: "user",
        createdAt: new Date().toISOString()
      });

      setStatus({ message: 'Account created! Please check your email to verify.', type: 'success' });
      
      setTimeout(() => {
        navigate('/'); // Send them to the login page
      }, 4000); 
      
    } catch (error) {
      console.error("Error signing up:", error);
      setStatus({ message: error.message, type: 'error' });
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <Link to="/" className="header-logo" style={{ marginBottom: '2rem' }}>
        <img src={Logo} style={{ height: '35px', width: 'auto' }} alt="SafeHer Logo" />
      </Link>

      <form className="auth-form" onSubmit={handleSignup}>
        <h1 className="title" style={{ fontSize: '1.8rem' }}>Create Account</h1>
        
        <h2>Email</h2>
        <input
          type="email"
          className="app-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          required
        />
        
        <h2>Phone Number</h2>
        <input
          type="tel"
          className="app-input"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="9876543210 (for alerts)"
          required
        />
        
        <h2>Password</h2>
        <input
          type="password"
          className="app-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          required
        />

        <button className="app-button primary-button" type="submit" disabled={loading}>
          {loading ? 'Signing up...' : 'Sign Up'}
        </button>
        
        <p className={`status-message ${status.type === 'success' ? 'success' : status.type === 'error' ? 'error' : ''}`}>
          {status.message}
        </p>

        <Link to="/" className="text-link">
          Already have an account? Log In
        </Link>
      </form>
    </div>
  );
}

export default Signup;