import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "./firebase";

function EmergencyContacts() {
  const navigate = useNavigate();
  const user = auth.currentUser;

  const [contacts, setContacts] = useState([]);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // -------------------------------
  // LOAD CONTACTS FROM BACKEND
  // -------------------------------
  useEffect(() => {
    if (!user) return;

    async function loadContacts() {
      try {
        const res = await fetch(
          `http://localhost:5000/api/emergency/get/${user.uid}`
        );
        const data = await res.json();
        setContacts(data.contacts || []);
      } catch (err) {
        console.error("Failed to load contacts", err);
      } finally {
        setLoading(false);
      }
    }

    loadContacts();
  }, [user]);

  // -------------------------------
  // ADD CONTACT
  // -------------------------------
  const handleAdd = async () => {
    if (!newName.trim() || !newPhone.trim() || !user) return;

    setSaving(true);

    // 🔥 Ensure Twilio-compatible phone format
    let phoneFinal = newPhone.trim();
    if (!phoneFinal.startsWith("+91")) {
      phoneFinal = "+91" + phoneFinal;
    }

    try {
      await fetch("http://localhost:5000/api/emergency/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          name: newName.trim(),
          phone: phoneFinal, // 🔥 FIXED FOR TWILIO
        }),
      });

      // After adding, fetch fresh list
      const res = await fetch(
        `http://localhost:5000/api/emergency/get/${user.uid}`
      );
      const data = await res.json();
      setContacts(data.contacts || []);

      setNewName("");
      setNewPhone("");
    } catch (err) {
      console.error("Add contact failed", err);
    } finally {
      setSaving(false);
    }
  };

  // -------------------------------
  // DELETE CONTACT
  // -------------------------------
  const handleDelete = async (contactId) => {
    if (!user) return;

    setContacts((prev) => prev.filter((c) => c.id !== contactId));

    try {
      await fetch("http://localhost:5000/api/emergency/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          contactId,
        }),
      });
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  return (
    <div className="mobile-frame">
      <div className="emg-shell">
        
        {/* Header */}
        <div className="emg-header">
          <button className="back-btn" onClick={() => navigate("/profile")}>
            ←
          </button>
          <h2 className="emg-title">Emergency Contacts</h2>
        </div>

        {/* Card */}
        <div className="emg-card">
          {loading ? (
            <p className="emg-muted">Loading...</p>
          ) : contacts.length === 0 ? (
            <p className="emg-muted">No contacts added yet.</p>
          ) : (
            <div className="emg-list">
              {contacts.map((c) => (
                <div className="emg-contact-row" key={c.id}>
                  <div className="emg-contact-main">
                    <span className="emg-contact-name">{c.name}</span>
                    <span className="emg-contact-phone">{c.phone}</span>
                  </div>
                  <button
                    className="emg-delete-btn"
                    onClick={() => handleDelete(c.id)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add Contact Inputs */}
          <div className="emg-add-block">
            <input
              className="emg-input"
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />

            <input
              className="emg-input"
              placeholder="Phone Number"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />

            <button
              className="emg-add-btn"
              onClick={handleAdd}
              disabled={saving}
            >
              {saving ? "Saving..." : "+ Add Contact"}
            </button>
          </div>

          <p className="emg-hint">
            These contacts will also receive an SMS when you trigger SOS.
          </p>
        </div>
      </div>
    </div>
  );
}

export default EmergencyContacts;



// import React, { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import { auth } from "./firebase";

// function EmergencyContacts() {
//   const navigate = useNavigate();
//   const user = auth.currentUser;

//   const [contacts, setContacts] = useState([]);
//   const [newName, setNewName] = useState("");
//   const [newPhone, setNewPhone] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);

//   // -------------------------------
//   // LOAD CONTACTS (FIXED URL)
//   // -------------------------------
//   useEffect(() => {
//     if (!user) return;

//     async function loadContacts() {
//       try {
//         const res = await fetch(
//           `http://localhost:5000/api/emergency/get/${user.uid}`
//         );
//         const data = await res.json();
//         setContacts(data.contacts || []);
//       } catch (err) {
//         console.error("Failed to load contacts", err);
//       } finally {
//         setLoading(false);
//       }
//     }

//     loadContacts();
//   }, [user]);

//   // -------------------------------
//   // ADD CONTACT
//   // -------------------------------
//   const handleAdd = async () => {
//     if (!newName.trim() || !newPhone.trim() || !user) return;

//     setSaving(true);

//     try {
//       await fetch("http://localhost:5000/api/emergency/add", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           uid: user.uid,
//           name: newName.trim(),
//           phone: newPhone.trim(),
//         }),
//       });

//       // Reload contacts (now includes ID)
//       const res = await fetch(
//         `http://localhost:5000/api/emergency/get/${user.uid}`
//       );
//       const data = await res.json();
//       setContacts(data.contacts || []);

//       setNewName("");
//       setNewPhone("");
//     } catch (err) {
//       console.error("Add contact failed", err);
//     } finally {
//       setSaving(false);
//     }
//   };

//   // -------------------------------
//   // DELETE CONTACT (FIXED)
//   // -------------------------------
//   const handleDelete = async (contactId) => {
//     if (!user) return;

//     // Instant UI delete
//     setContacts((prev) => prev.filter((c) => c.id !== contactId));

//     try {
//       await fetch("http://localhost:5000/api/emergency/delete", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           uid: user.uid,
//           contactId,
//         }),
//       });
//     } catch (err) {
//       console.error("Delete failed", err);
//     }
//   };

//   return (
//     <div className="mobile-frame">
//       <div className="emg-shell">

//         {/* Header */}
//         <div className="emg-header">
//           <button className="back-btn" onClick={() => navigate("/profile")}>
//             ←
//           </button>
//           <h2 className="emg-title">Emergency Contacts</h2>
//         </div>

//         {/* Card */}
//         <div className="emg-card">
//           {loading ? (
//             <p className="emg-muted">Loading...</p>
//           ) : contacts.length === 0 ? (
//             <p className="emg-muted">No contacts added yet.</p>
//           ) : (
//             <div className="emg-list">
//               {contacts.map((c) => (
//                 <div className="emg-contact-row" key={c.id}>
//                   <div>
//                     <span className="emg-contact-name">{c.name}</span>
//                     <span className="emg-contact-phone">{c.phone}</span>
//                   </div>

//                   <button
//                     className="emg-delete-btn"
//                     onClick={() => handleDelete(c.id)}
//                   >
//                     ✕
//                   </button>
//                 </div>
//               ))}
//             </div>
//           )}

//           {/* Add new contact */}
//           <div className="emg-add-block">
//             <input
//               className="emg-input"
//               placeholder="Name"
//               value={newName}
//               onChange={(e) => setNewName(e.target.value)}
//             />
//             <input
//               className="emg-input"
//               placeholder="Phone Number"
//               value={newPhone}
//               onChange={(e) => setNewPhone(e.target.value)}
//             />

//             <button
//               className="emg-add-btn"
//               onClick={handleAdd}
//               disabled={saving}
//             >
//               {saving ? "Saving..." : "+ Add Contact"}
//             </button>
//           </div>

//           <p className="emg-hint">
//             These contacts will also receive an SMS when you trigger SOS.
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default EmergencyContacts;
