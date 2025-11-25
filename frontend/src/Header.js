import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from './firebase';
import { signOut } from 'firebase/auth';
// Assuming Logo.svg is in the same directory. If not, adjust path or use text.
// If Logo.svg is missing, we can use a text placeholder.
// import Logo from './Logo.svg'; 

function Header() {
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut(auth).then(() => {
      navigate('/');
    }).catch((error) => {
      console.error("Logout Error:", error);
    });
  };

  const user = auth.currentUser;

  return (
    <header className="app-header">
      <Link to="/app" className="header-logo" style={{ textDecoration: 'none', color: 'white', fontSize: '1.5rem', fontWeight: 'bold' }}>
        SafeHer
        {/* <img src={Logo} style={{ height: '35px', width: 'auto' }} alt="SafeHer Logo" /> */}
      </Link>
      <nav className="header-nav" style={{ marginLeft: 'auto' }}>
        {user && (
          <div style={{ display: 'flex', gap: '15px' }}>
            <Link to="/profile" className="header-nav-link" style={{ color: 'white', textDecoration: 'none' }}>Profile</Link>
            <button onClick={handleLogout} className="header-nav-link" style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '1rem' }}>Logout</button>
          </div>
        )}
      </nav>
    </header>
  );
}

export default Header;