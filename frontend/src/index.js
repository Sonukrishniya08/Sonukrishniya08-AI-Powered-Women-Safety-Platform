import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// Import all our page components
import App from './App';
import Tracker from './Tracker';
import Login from './Login';
import Signup from './Signup'; 
import Profile from './Profile'; 
import FakeCall from './FakeCall'; // <-- 1. Import FakeCall
import ProtectedRoute from './ProtectedRoute'; 

import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Route 1: The Login Page */}
        <Route path="/" element={<Login />} />

        {/* Route 2: The Signup Page */}
        <Route path="/signup" element={<Signup />} />

        {/* Route 3: Protected Pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<App />} />
          <Route path="/track/:sessionId" element={<Tracker />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/fakecall" element={<FakeCall />} /> {/* <-- 2. Add the route */}
        </Route>
        
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);