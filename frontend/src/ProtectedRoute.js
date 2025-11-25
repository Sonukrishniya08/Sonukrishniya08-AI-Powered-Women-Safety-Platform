import React, { useState, useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';

function ProtectedRoute() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // This listener checks the user's login state
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    // Cleanup the listener when the component unmounts
    return () => unsubscribe();
  }, []);

  if (loading) {
    // Show a loading message while we check the auth state
    return <div style={{ color: 'white' }}>Loading...</div>;
  }

  // If a user is logged in, show the child page (App or Tracker)
  // Otherwise, redirect them to the login page
  return user ? <Outlet /> : <Navigate to="/" replace />;
}

export default ProtectedRoute;