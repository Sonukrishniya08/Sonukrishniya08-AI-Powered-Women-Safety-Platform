import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { auth } from "./firebase";

function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

  // Apply theme on mount
  useEffect(() => {
    if (theme === "light") document.body.classList.add("light-theme");
    else document.body.classList.remove("light-theme");
  }, [theme]);

  const logout = async () => {
    await auth.signOut();
    navigate("/");
  };

  const isHome = location.pathname === "/app";

  return (
    <div className="header-bg">
    <header className="header-shell-pink">
      {/* MAIN TOP BAR */}
      <div className="header-top-row">
        <div className="header-left-group" onClick={() => navigate("/app")}>
          <span className="header-shield">🛡️</span>
          <span className="header-brand-text">SafeHer</span>
        </div>

        <div className="header-right-group">
          <button
            className="header-icon-btn"
            onClick={() => setMenuOpen((o) => !o)}
          >
            ☰
          </button>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="header-search-bar">
        <span className="search-icon">🔍</span>
        <input
          className="header-search-input"
          placeholder="Search: map, chat, fake call..."
        />
        <span className="mic-icon">🎤</span>
      </div>

      {/* DROPDOWN MENU */}
      {menuOpen && (
        <div className="header-menu-pink">
          <button
            className="menu-item-pink"
            onClick={() => {
              navigate("/profile");
              setMenuOpen(false);
            }}
          >
            👤 My Profile
          </button>
          <button
            className="menu-item-pink"
            onClick={() => {
              navigate("/settings");
              setMenuOpen(false);
            }}
          >
            ⚙️ Settings
          </button>

          {!isHome && (
            <button
              className="menu-item-pink"
              onClick={() => {
                navigate("/app");
                setMenuOpen(false);
              }}
            >
              🏠 Back to Home
            </button>
          )}

          <button className="menu-item-pink logout" onClick={logout}>
            🚪 Logout
          </button>
        </div>
      )}
    </header>
    </div>
  );
}

export default Header;


// import React, { useState } from "react";
// import { useNavigate, useLocation } from "react-router-dom";
// import { auth } from "./firebase";

// function Header() {
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [menuOpen, setMenuOpen] = useState(false);

//   const isHome = location.pathname === "/app";

//   return (
//     <header className="header-pink-wrapper">
//       {/* HEADER CONTAINER */}
//       <div className="header-pink-card">

//         {/* LEFT ICON */}
//         <div className="header-left-icon" onClick={() => navigate("/app")}>
//           🛡️
//         </div>

//         {/* SEARCH BAR */}
//         <div className="header-search-pink">
//           <span className="header-search-icon-pink">🔍</span>
//           <input
//             className="header-search-input-pink"
//             placeholder="Search: map, chat, fake call…"
//           />
//         </div>

//         {/* RIGHT MIC BUTTON */}
//         <button className="header-mic-btn">🎤</button>

//         {/* RIGHT MENU ICON */}
//         <button
//           className="header-menu-btn"
//           onClick={() => setMenuOpen((o) => !o)}
//         >
//           ☰
//         </button>
//       </div>

//       {/* POPUP MENU */}
//       {menuOpen && (
//         <div className="header-dropdown-menu">
//           <button
//             className="dropdown-item"
//             onClick={() => {
//               navigate("/profile");
//               setMenuOpen(false);
//             }}
//           >
//             👤 My Profile
//           </button>

//           <button
//             className="dropdown-item"
//             onClick={() => {
//               navigate("/settings");
//               setMenuOpen(false);
//             }}
//           >
//             ⚙️ Settings
//           </button>

//           {!isHome && (
//             <button
//               className="dropdown-item"
//               onClick={() => {
//                 navigate("/app");
//                 setMenuOpen(false);
//               }}
//             >
//               🏠 Home
//             </button>
//           )}

//           <button
//             className="dropdown-item logout"
//             onClick={async () => {
//               await auth.signOut();
//               navigate("/");
//             }}
//           >
//             🚪 Logout
//           </button>
//         </div>
//       )}
//     </header>
//   );
// }

// export default Header;
