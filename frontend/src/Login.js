import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { auth } from "./firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import Logo from "./Logo.svg";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ message: "", type: "" });
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ message: "Logging in...", type: "" });

    try {
      await signInWithEmailAndPassword(auth, email, password);
      setStatus({ message: "Login Successful!", type: "success" });
      navigate("/app");
    } catch (error) {
      console.error("Error logging in:", error);
      if (error.code === "auth/invalid-credential") {
        setStatus({ message: "Invalid email or password.", type: "error" });
      } else {
        setStatus({ message: error.message, type: "error" });
      }
    }
    setLoading(false);
  };

  return (
    <div className="screen-pink-bg">
      <div className="auth-stack-bg" />

      <div className="auth-card login-card">
        {/* <div className="auth-logo-row">
          <img src={Logo} alt="SafeHer" className="auth-logo" />
          <span className="auth-app-name">SafeHer</span>
        </div> */}

        <h1 className="auth-title">Log In</h1>

        <form onSubmit={handleLogin} className="auth-form-pink">
          <label className="auth-label">Email or Phone</label>
          <div className="auth-input-wrapper">
            <input
              type="email"
              className="auth-input-pink"
              placeholder="Enter email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label className="auth-label">Password</label>
          <div className="auth-input-wrapper">
            <input
              type="password"
              className="auth-input-pink"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            className="auth-primary-btn"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Log In"}
          </button>

          <p
            className={
              "auth-status " +
              (status.type === "success"
                ? "success"
                : status.type === "error"
                ? "error"
                : "")
            }
          >
            {status.message}
          </p>

          <p className="auth-footer-text">
            Don’t have an account?{" "}
            <Link to="/signup" className="auth-link">
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;


// import React, { useState } from "react";
// import { useNavigate, Link } from "react-router-dom";
// import { auth } from "./firebase";
// import { signInWithEmailAndPassword } from "firebase/auth";

// function Login() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [status, setStatus] = useState({ message: "", type: "" });

//   const navigate = useNavigate();

//   const handleLogin = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setStatus({ message: "Checking your account...", type: "" });

//     try {
//       const userCred = await signInWithEmailAndPassword(auth, email, password);

//       if (!userCred.user.emailVerified) {
//         setStatus({
//           message: "Please verify your email before logging in.",
//           type: "error",
//         });
//         await auth.signOut();
//       } else {
//         setStatus({ message: "Login successful!", type: "success" });
//         setTimeout(() => navigate("/app"), 800);
//       }
//     } catch (err) {
//       console.error(err);
//       setStatus({
//         message: "Invalid email or password.",
//         type: "error",
//       });
//     }

//     setLoading(false);
//   };

//   return (
//     <div className="auth-shell">
//       <div className="auth-card fadeInUp">
//         <div className="auth-brand">
//           <div className="brand-logo-big">🛡️</div>
//           <h1 className="brand-title">SafeHer</h1>
//           <p className="brand-subtitle">Your personal safety companion</p>
//         </div>

//         <form onSubmit={handleLogin} className="auth-form-section">
//           <label className="input-label">Email</label>
//           <input
//             className="input-field"
//             type="email"
//             placeholder="user@example.com"
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             required
//           />

//           <label className="input-label">Password</label>
//           <input
//             className="input-field"
//             type="password"
//             placeholder="Your password"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             required
//           />

//           <button className="btn-primary" disabled={loading}>
//             {loading ? "Logging in..." : "Login"}
//           </button>

//           <p className={`status-banner ${status.type}`}>{status.message}</p>
//         </form>

//         <div className="auth-bottom-text">
//           <Link to="/signup" className="auth-link">
//             Create a new account →
//           </Link>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default Login;
