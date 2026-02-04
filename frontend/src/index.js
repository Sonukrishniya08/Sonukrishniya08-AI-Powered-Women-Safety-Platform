import React from "react";
import ReactDOM from "react-dom/client";

import "./index.css";
import "./App.css";

import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Login from "./Login";
import Signup from "./Signup";
import App from "./App";
import Profile from "./Profile";
import EmergencyContacts from "./EmergencyContacts";
import SafePlaces from "./SafePlaces";
import Tracker from "./Tracker";
import FakeCall from "./FakeCall";
import ProtectedRoute from "./ProtectedRoute";
import AiChat from "./AiChat";
import Settings from "./Settings";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <div className="mobile-frame">
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<App />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/emergency-contacts" element={<EmergencyContacts />} />
          <Route path="/safe-places" element={<SafePlaces />} />
          <Route path="/track/:sessionId" element={<Tracker />} />
          {/* FakeCall is normally opened as overlay from App, but route kept if needed */}
          <Route path="/fakecall" element={<FakeCall onEndCall={() => window.history.back()} />} />
          <Route path="/ai" element={<AiChat />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
  </div>
);
