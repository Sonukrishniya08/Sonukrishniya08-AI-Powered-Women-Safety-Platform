import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { database } from "./firebase";
import { ref, onValue } from "firebase/database";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";

const mapContainerStyle = {
  width: "100vw",
  height: "100vh",
};

function Tracker() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [currentPosition, setCurrentPosition] = useState(null);

  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY,
  });

  useEffect(() => {
    const sessionRef = ref(database, "sessions/" + sessionId);
    const unsub = onValue(sessionRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setCurrentPosition({ lat: data.lat, lng: data.lng });
      }
    });
    return () => unsub();
  }, [sessionId]);

  if (!isLoaded) {
    return <div className="loading-centered">Loading map...</div>;
  }

  return (
    <div className="tracker-shell">
      <div className="tracker-header">
        <button className="back-btn" onClick={() => navigate("/app")}>
          ←
        </button>
        <h3 className="tracker-title">Live Tracking</h3>
      </div>

      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={currentPosition || { lat: 20.5937, lng: 78.9629 }}
        zoom={currentPosition ? 17 : 5}
        options={{
          disableDefaultUI: true,
          gestureHandling: "greedy",
        }}
      >
        {currentPosition && <Marker position={currentPosition} />}
      </GoogleMap>
    </div>
  );
}

export default Tracker;
