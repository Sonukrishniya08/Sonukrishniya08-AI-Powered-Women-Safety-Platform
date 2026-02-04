import React from "react";
import { useNavigate } from "react-router-dom";

function Settings() {
  const navigate = useNavigate();

  return (
    <div className="settings-shell fadeInUp">

      <div className="settings-header">
        <button className="back-btn" onClick={() => navigate("/app")}>←</button>
        <h3 className="settings-title">Settings</h3>
      </div>

      <div className="settings-card fadeIn">

        <p style={{color:"#ff4f7b", fontWeight:"600", marginBottom:"8px"}}>
          General Settings
        </p>

        <button className="profile-menu-item">
          🔔 Notification Preferences
        </button>

        <button className="profile-menu-item">
          🛡  Privacy & Permissions
        </button>

        <button className="profile-menu-item">
          📁 Storage & Evidence
        </button>

        <button className="profile-menu-item">
          💗 Support / Help Center
        </button>

        <button 
          className="profile-menu-item accent" 
          onClick={() => navigate("/")}
        >
          🔓 Logout
        </button>

      </div>
    </div>
  );
}

export default Settings;
