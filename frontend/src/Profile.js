import React, { useState, useEffect, useRef } from "react";
import { auth, database } from "./firebase";
import { ref, onValue, update, remove, set } from "firebase/database";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { geohashForLocation } from "geofire-common";

function Profile() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState({ message: "", type: "" });
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("user");
  const [isOnDuty, setIsOnDuty] = useState(false);

  const locationWatchIdRef = useRef(null);
  const navigate = useNavigate();

  // ============================================================
  // LOAD USER DATA + onDuty state
  // ============================================================
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);

        const userRef = ref(database, "users/" + currentUser.uid);

        onValue(userRef, (snapshot) => {
          const data = snapshot.val() || {};

          if (data.phone) setPhoneNumber(data.phone.replace("+91", ""));
          if (data.role) setUserRole(data.role);

          // Load persisted onDuty state
          if (data.onDuty === true) {
            setIsOnDuty(true);
          } else {
            setIsOnDuty(false);
          }

          setLoading(false);
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // ============================================================
  // HANDLE ON-DUTY / LOCATION SHARING
  // ============================================================
  useEffect(() => {
    if (!user || userRole !== "volunteer") return;

    const uid = user.uid;

    if (isOnDuty) {
      // Save onDuty = true
      update(ref(database, "users/" + uid), { onDuty: true });

      setStatus({ message: "Going on-duty...", type: "" });

      // Start GPS tracking
      locationWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const hash = geohashForLocation([latitude, longitude]);

          const volRef = ref(database, "volunteer_locations/" + uid);

          set(volRef, {
            lat: latitude,
            lng: longitude,
            geohash: hash,
            updatedAt: Date.now(),
          });

          setStatus({
            message: "You are on-duty and sharing your location.",
            type: "success",
          });
        },
        (err) => {
          console.error("GPS error:", err);
          setStatus({
            message: "Enable GPS for volunteering.",
            type: "error",
          });

          // Set back to off
          setIsOnDuty(false);
          update(ref(database, "users/" + uid), { onDuty: false });
        },
        { enableHighAccuracy: true }
      );
    } else {
      // OFF-DUTY — Stop GPS + Remove location + Save offDuty
      update(ref(database, "users/" + user.uid), { onDuty: false });

      if (locationWatchIdRef.current) {
        navigator.geolocation.clearWatch(locationWatchIdRef.current);
        locationWatchIdRef.current = null;
      }

      remove(ref(database, "volunteer_locations/" + user.uid));

      setStatus({
        message: "You are off-duty.",
        type: "",
      });
    }

    return () => {
      if (locationWatchIdRef.current) {
        navigator.geolocation.clearWatch(locationWatchIdRef.current);
      }
    };
  }, [isOnDuty, user, userRole]);

  // ============================================================
  // SAVE PROFILE
  // ============================================================
  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ message: "Saving...", type: "" });

    if (phoneNumber.length !== 10) {
      setStatus({
        message: "Enter a valid 10-digit number.",
        type: "error",
      });
      setLoading(false);
      return;
    }

    try {
      await update(ref(database, "users/" + user.uid), {
        phone: "+91" + phoneNumber,
        email: user.email,
      });

      setStatus({ message: "Profile saved!", type: "success" });
    } catch (error) {
      console.error("Save error:", error);
      setStatus({ message: "Failed to save.", type: "error" });
    }

    setLoading(false);
  };

  // ============================================================
  // BECOME VOLUNTEER
  // ============================================================
  const handleBecomeVolunteer = async () => {
    if (!window.confirm("Register as volunteer?")) return;

    setLoading(true);

    try {
      await update(ref(database, "users/" + user.uid), { role: "volunteer" });
      setUserRole("volunteer");

      setStatus({
        message: "You are now a volunteer!",
        type: "success",
      });
    } catch (err) {
      console.error(err);
      setStatus({
        message: "Volunteer registration failed.",
        type: "error",
      });
    }

    setLoading(false);
  };

  // ============================================================
  // LOGOUT
  // ============================================================
  const handleLogout = () => {
    signOut(auth).then(() => navigate("/"));
  };

  if (loading && !user) {
    return (
      <div className="screen-pink-bg center-text">
        <p className="auth-status">Loading...</p>
      </div>
    );
  }

  return (
    <div className="screen-pink-bg profile-screen">
      {/* main card */}
      <div className="profile-card-pink">
        <div className="profile-avatar-circle">
          <span>👩</span>
        </div>

        <h2 className="profile-name">{user?.email?.split("@")[0]}</h2>
        <p className="profile-id-text">
          {user?.email}
          <br />+91 {phoneNumber}
        </p>

        <form className="profile-edit-form" onSubmit={handleSave}>
          <label className="auth-label">Update Phone Number</label>

          <div className="auth-input-wrapper">
            <span className="auth-input-icon">📱</span>
            <input
              type="tel"
              className="auth-input-pink"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="9876543210"
            />
          </div>

          <button className="auth-primary-btn" disabled={loading}>
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </form>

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
      </div>

      {/* menu */}
      <div className="profile-menu-card">
        <button className="profile-menu-item" onClick={() => navigate("/app")}>
          🏠 Home Page
        </button>
        <button className="profile-menu-item">📘 How to Use</button>
        <button className="profile-menu-item">💬 Feedback</button>
        <button className="profile-menu-item">⚖️ Legal</button>
        <button className="profile-menu-item">📤 Share</button>

        {userRole === "user" && (
          <button
            className="profile-menu-item accent"
            onClick={handleBecomeVolunteer}
          >
            🤝 Become a Volunteer
          </button>
        )}

        {userRole === "volunteer" && (
          <div className="profile-volunteer-toggle">
            <span>On-Duty Volunteer</span>

            <label className="switch">
              <input
                type="checkbox"
                checked={isOnDuty}
                onChange={(e) => setIsOnDuty(e.target.checked)}
              />
              <span className="slider round" />
            </label>
          </div>
        )}

        <button
          className="profile-menu-item accent"
          onClick={() => navigate("/emergency-contacts")}
        >
          👥 Emergency Contacts
        </button>

        <button className="profile-logout-btn" onClick={handleLogout}>
          Log Out
        </button>
      </div>
    </div>
  );
}

export default Profile;



// import React, { useState, useEffect, useRef } from "react";
// import { auth, database } from "./firebase";
// import { ref, onValue, update, remove, set,onValue } from "firebase/database";
// import { onAuthStateChanged, signOut } from "firebase/auth";
// import { useNavigate } from "react-router-dom";
// import { geohashForLocation } from "geofire-common";

// function Profile() {
//   const [phoneNumber, setPhoneNumber] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [status, setStatus] = useState({ message: "", type: "" });
//   const [user, setUser] = useState(null);
//   const [userRole, setUserRole] = useState("user");
//   const [isOnDuty, setIsOnDuty] = useState(false);
//   const locationWatchIdRef = useRef(null);
//   const navigate = useNavigate();

//   // Load user + profile
//   useEffect(() => {
//     const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
//       if (currentUser) {
//         setUser(currentUser);
//         const userRef = ref(database, "users/" + currentUser.uid);

//         onValue(userRef, (snapshot) => {
//           const data = snapshot.val();
//           if (data) {
//             if (data.phone) setPhoneNumber(data.phone.replace("+91", ""));
//             if (data.role) setUserRole(data.role);
//           }
//           setLoading(false);
//         });
//       } else {
//         setUser(null);
//         setLoading(false);
//       }
//     });
//     return () => unsubscribe();
//   }, []);

//   // On-duty logic for volunteers
//   useEffect(() => {
//     if (isOnDuty && user && userRole === "volunteer") {
//       setStatus({ message: "Going on-duty...", type: "" });

//       locationWatchIdRef.current = navigator.geolocation.watchPosition(
//         (position) => {
//           const { latitude, longitude } = position.coords;
//           const hash = geohashForLocation([latitude, longitude]);
//           const uid = auth.currentUser.uid;

//           const volunteerLocationRef = ref(
//             database,
//             "volunteer_locations/" + uid
//           );
//           set(volunteerLocationRef, {
//             lat: latitude,
//             lng: longitude,
//             geohash: hash,
//             updatedAt: Date.now(),
//           });
//           setStatus({
//             message: "You are on-duty and sharing your location.",
//             type: "success",
//           });
//         },
//         (error) => {
//           console.error("Error watching position:", error);
//           setStatus({
//             message: "Could not get location. Please enable GPS.",
//             type: "error",
//           });
//           setIsOnDuty(false);
//         },
//         { enableHighAccuracy: true }
//       );
//     } else {
//       if (locationWatchIdRef.current) {
//         navigator.geolocation.clearWatch(locationWatchIdRef.current);
//         locationWatchIdRef.current = null;
//       }
//       if (user) {
//         const volunteerLocationRef = ref(
//           database,
//           "volunteer_locations/" + user.uid
//         );
//         remove(volunteerLocationRef);
//       }
//     }

//     return () => {
//       if (locationWatchIdRef.current) {
//         navigator.geolocation.clearWatch(locationWatchIdRef.current);
//       }
//     };
//   }, [isOnDuty, user, userRole]);

//   const handleSave = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setStatus({ message: "Saving...", type: "" });

//     if (phoneNumber.length !== 10) {
//       setStatus({
//         message: "Please enter a valid 10-digit phone number.",
//         type: "error",
//       });
//       setLoading(false);
//       return;
//     }

//     try {
//       const userRef = ref(database, "users/" + user.uid);
//       await update(userRef, {
//         phone: "+91" + phoneNumber,
//         email: user.email,
//       });
//       setStatus({ message: "Profile saved successfully!", type: "success" });
//     } catch (error) {
//       console.error("Error saving profile:", error);
//       setStatus({ message: "Failed to save profile.", type: "error" });
//     }
//     setLoading(false);
//   };

//   const handleBecomeVolunteer = async () => {
//     if (
//       !window.confirm(
//         "Register as volunteer? You may be alerted to nearby emergencies."
//       )
//     ) {
//       return;
//     }

//     setLoading(true);
//     setStatus({ message: "Registering as volunteer...", type: "" });
//     try {
//       const userRef = ref(database, "users/" + user.uid);
//       await update(userRef, { role: "volunteer" });
//       setUserRole("volunteer");
//       setStatus({
//         message: "You are now registered as a volunteer!",
//         type: "success",
//       });
//     } catch (error) {
//       console.error("Error registering volunteer:", error);
//       setStatus({ message: "Volunteer registration failed.", type: "error" });
//     }
//     setLoading(false);
//   };

//   const handleLogout = () => {
//     signOut(auth)
//       .then(() => navigate("/"))
//       .catch((err) => console.error("Logout error:", err));
//   };

//   if (loading && !user) {
//     return (
//       <div className="screen-pink-bg center-text">
//         <p className="auth-status">Loading...</p>
//       </div>
//     );
//   }

//   return (
//     <div className="screen-pink-bg profile-screen">
//       {/* main pink rounded card */}
//       <div className="profile-card-pink">
//         <div className="profile-avatar-circle">
//           <span>👩</span>
//         </div>
//         <h2 className="profile-name">
//           {user?.email?.split("@")[0] || "User"}
//         </h2>
//         <p className="profile-id-text">
//           {user?.email}
//           <br />
//           +91 {phoneNumber || "Phone not set"}
//         </p>

//         <form className="profile-edit-form" onSubmit={handleSave}>
//           <label className="auth-label">Update Phone Number</label>
//           <div className="auth-input-wrapper">
//             <span className="auth-input-icon">📱</span>
//             <input
//               type="tel"
//               className="auth-input-pink"
//               value={phoneNumber}
//               onChange={(e) => setPhoneNumber(e.target.value)}
//               placeholder="9876543210"
//               required
//             />
//           </div>

//           <button
//             type="submit"
//             className="auth-primary-btn"
//             disabled={loading}
//           >
//             {loading ? "Saving..." : "Save Profile"}
//           </button>
//         </form>

//         <p
//           className={
//             "auth-status " +
//             (status.type === "success"
//               ? "success"
//               : status.type === "error"
//               ? "error"
//               : "")
//           }
//         >
//           {status.message}
//         </p>
//       </div>

//       {/* Menu style like screenshot */}
//       <div className="profile-menu-card">
//         <button
//           className="profile-menu-item"
//           onClick={() => navigate("/app")}
//         >
//           🏠 Home Page
//         </button>
//         <button className="profile-menu-item">📘 How to Use</button>
//         <button className="profile-menu-item">💬 Feedback</button>
//         <button className="profile-menu-item">⚖️ Legal</button>
//         <button className="profile-menu-item">📤 Share</button>

//         {userRole === "user" && (
//           <button
//             className="profile-menu-item accent"
//             onClick={handleBecomeVolunteer}
//             disabled={loading}
//           >
//             🤝 Become a Volunteer
//           </button>
//         )}

//         {userRole === "volunteer" && (
//           <div className="profile-volunteer-toggle">
//             <span>On-Duty Volunteer</span>
//             <label className="switch">
//               <input
//                 type="checkbox"
//                 checked={isOnDuty}
//                 onChange={(e) => setIsOnDuty(e.target.checked)}
//               />
//               <span className="slider round" />
//             </label>
//           </div>
//         )}

//         <button
//           className="profile-menu-item accent"
//           onClick={() => navigate("/emergency-contacts")}
//         >👥 Emergency Contacts </button>

//         <button className="profile-logout-btn" onClick={handleLogout}>
//           Log Out
//         </button>
//       </div>
//     </div>
//   );
// }

// export default Profile;
