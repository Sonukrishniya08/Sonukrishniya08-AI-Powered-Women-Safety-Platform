import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { auth, database } from "./firebase";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { ref, set } from "firebase/database";
import Logo from "./Logo.svg";

function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ message: "", type: "" });
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ message: "Creating account...", type: "" });

    if (phoneNumber.length !== 10) {
      setStatus({
        message: "Please enter a valid 10-digit phone number.",
        type: "error",
      });
      setLoading(false);
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      await sendEmailVerification(user);

      await set(ref(database, "users/" + user.uid), {
        email: user.email,
        phone: "+91" + phoneNumber,
        role: "user",
        createdAt: new Date().toISOString(),
      });

      setStatus({
        message: "Account created! Check your email to verify.",
        type: "success",
      });

      setTimeout(() => {
        navigate("/");
      }, 3500);
    } catch (error) {
      console.error("Error signing up:", error);
      setStatus({ message: error.message, type: "error" });
      setLoading(false);
    }
  };

  return (
    <div className="screen-pink-bg">
      <div className="auth-stack-bg" />

      <div className="auth-card login-card">
        {/* <div className="auth-logo-row">
          <img src={Logo} alt="SafeHer" className="auth-logo" />
          <span className="auth-app-name">SafeHer</span>
        </div> */}

        <h1 className="auth-title">Create Account</h1>

        <form onSubmit={handleSignup} className="auth-form-pink">
          <label className="auth-label">Email</label>
          <div className="auth-input-wrapper">
            <input
              type="email"
              className="auth-input-pink"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label className="auth-label">Phone Number</label>
          <div className="auth-input-wrapper">
            <input
              type="tel"
              className="auth-input-pink"
              placeholder="9876543210"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
            />
          </div>

          <label className="auth-label">Password</label>
          <div className="auth-input-wrapper">
            <input
              type="password"
              className="auth-input-pink"
              placeholder="At least 6 characters"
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
            {loading ? "Signing up..." : "Sign Up"}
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
            Already have an account?{" "}
            <Link to="/" className="auth-link">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Signup;


// import React, { useState } from "react";
// import { useNavigate, Link } from "react-router-dom";
// import { auth, database } from "./firebase";
// import {
//   createUserWithEmailAndPassword,
//   sendEmailVerification,
// } from "firebase/auth";
// import { ref, set } from "firebase/database";

// function Signup() {
//   const [email, setEmail] = useState("");
//   const [phoneNumber, setPhoneNumber] = useState("");
//   const [password, setPassword] = useState("");
//   const [status, setStatus] = useState({ message: "", type: "" });
//   const [loading, setLoading] = useState(false);

//   const navigate = useNavigate();

//   const handleSignup = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setStatus({ message: "Creating your account...", type: "" });

//     if (phoneNumber.length !== 10) {
//       setStatus({
//         message: "Enter a valid 10-digit phone number.",
//         type: "error",
//       });
//       setLoading(false);
//       return;
//     }

//     if (password.length < 6) {
//       setStatus({
//         message: "Password must be at least 6 characters.",
//         type: "error",
//       });
//       setLoading(false);
//       return;
//     }

//     try {
//       const userCred = await createUserWithEmailAndPassword(
//         auth,
//         email,
//         password
//       );
//       const user = userCred.user;

//       await sendEmailVerification(user);

//       await set(ref(database, "users/" + user.uid), {
//         email: user.email,
//         phone: "+91" + phoneNumber,
//         role: "user",
//         createdAt: new Date().toISOString(),
//       });

//       setStatus({
//         message: "Account created! Check email for verification.",
//         type: "success",
//       });

//       setTimeout(() => navigate("/"), 2500);
//     } catch (err) {
//       console.error(err);
//       setStatus({ message: err.message, type: "error" });
//     }

//     setLoading(false);
//   };

//   return (
//     <div className="auth-shell">
//       <div className="auth-card fadeInUp">
//         <div className="auth-brand">
//           <div className="brand-logo-big">🛡️</div>
//           <h1 className="brand-title">SafeHer</h1>
//           <p className="brand-subtitle">Join the women safety network</p>
//         </div>

//         <form onSubmit={handleSignup} className="auth-form-section">
//           <label className="input-label">Email</label>
//           <input
//             className="input-field"
//             type="email"
//             placeholder="user@example.com"
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             required
//           />

//           <label className="input-label">Phone Number</label>
//           <input
//             className="input-field"
//             type="tel"
//             placeholder="9876543210"
//             value={phoneNumber}
//             onChange={(e) => setPhoneNumber(e.target.value)}
//             required
//           />

//           <label className="input-label">Password</label>
//           <input
//             className="input-field"
//             type="password"
//             placeholder="At least 6 characters"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             required
//           />

//           <button className="btn-primary" disabled={loading}>
//             {loading ? "Signing up..." : "Sign Up"}
//           </button>

//           <p className={`status-banner ${status.type}`}>{status.message}</p>
//         </form>

//         <div className="auth-bottom-text">
//           <Link to="/" className="auth-link">
//             Already have an account? Login →
//           </Link>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default Signup;
