// import React, { useState } from "react";
// import axios from "axios";

// export default function SafePlaces() {
//   const [area, setArea] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [result, setResult] = useState(null);
//   const [error, setError] = useState("");

//   const handleSearch = async () => {
//     if (!area.trim()) return;

//     setLoading(true);
//     setError("");
//     setResult(null);

//     try {
//       const res = await axios.post("http://localhost:5001/predict_safety", {
//         area: area.trim(),
//       });

//       setResult(res.data);
//     } catch (err) {
//       setError(err.response?.data?.error || "Something went wrong");
//     }

//     setLoading(false);
//   };

//   return (
//     <div className="screen-pink-bg safe-places-screen">
//       <h2 className="safe-title">Safe Places</h2>

//       <input
//         type="text"
//         placeholder="Enter Pune area (e.g., Hinjewadi)"
//         className="auth-input-pink"
//         value={area}
//         onChange={(e) => setArea(e.target.value)}
//       />

//       <button className="auth-primary-btn" onClick={handleSearch}>
//         {loading ? "Checking..." : "Check Safety Score"}
//       </button>

//       {error && <p className="auth-status error">{error}</p>}

//       {result && (
//         <div className="result-card">
//           <h3>{result.area}</h3>
//           <p className="score">Safety Score: {result.safety_score}/10</p>
//           <p className="message">{result.message}</p>

//           <h4>Details:</h4>
//           <ul>
//             <li>Total Crimes: {result.details.Total_Crimes}</li>
//             <li>Streetlight Score: {result.details.Streetlight_Score}</li>
//             <li>Police Score: {result.details.Police_Station_Score}</li>
//             <li>Commercial Score: {result.details.Commercial_Score}</li>
//           </ul>
//         </div>
//       )}
//     </div>
//   );
// }


import React, { useState } from "react";
import axios from "axios";

export default function SafePlaces() {
  const [area, setArea] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    if (!area.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await axios.post("http://localhost:5001/predict_safety", {
        area: area.trim(),
      });

      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong");
    }

    setLoading(false);
  };

  const getScoreColor = (score) => {
    if (score >= 8) return "green";
    if (score >= 5) return "orange";
    return "red";
  };

  return (
    <div className="safe-container">
      <h2 className="safe-title">Safe Places</h2>

      <div className="safe-input-box">
        <input
          type="text"
          placeholder="Enter Pune area (e.g., Hinjewadi)"
          className="safe-input"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        />
      </div>

      <button className="safe-btn" onClick={handleSearch}>
        {loading ? "Checking..." : "Check Safety Score"}
      </button>

      {error && <p className="safe-error">{error}</p>}

      {result && (
        <div className="safe-result-card fade-in">
          <h3 className="safe-area">{result.area}</h3>

          <div
            className={`safe-score-badge ${getScoreColor(
              result.safety_score
            )}`}
          >
            {result.safety_score}/10
          </div>

          <p className="safe-message">{result.message}</p>

          <div className="safe-detail-box">
            <h4>📊 Area Details</h4>
            <ul>
              <li>Total Crimes: {result.details.Total_Crimes}</li>
              <li>Streetlight Score: {result.details.Streetlight_Score}</li>
              <li>Police Score: {result.details.Police_Station_Score}</li>
              <li>Commercial Score: {result.details.Commercial_Score}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
