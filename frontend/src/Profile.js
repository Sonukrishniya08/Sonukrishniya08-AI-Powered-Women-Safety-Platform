import React, { useState, useEffect, useRef } from 'react';
import { auth, database } from './firebase';
import { ref, onValue, update, remove, set } from "firebase/database"; // Import set and remove
import { onAuthStateChanged } from 'firebase/auth'; 
import { Link } from 'react-router-dom';
import Header from './Header';
import { geohashForLocation } from 'geofire-common'; // Import GeoFire

function Profile() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState({ message: '', type: '' });
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState('user');

  // --- New state for volunteers ---
  const [isOnDuty, setIsOnDuty] = useState(false);
  // This ref will hold the ID of our location "watch" so we can stop it later
  const locationWatchIdRef = useRef(null);

  // Effect to load user profile
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userRef = ref(database, 'users/' + currentUser.uid);
        
        onValue(userRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            if (data.phone) setPhoneNumber(data.phone.replace('+91', ''));
            if (data.role) setUserRole(data.role);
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

  // --- New Effect to handle "On-Duty" logic ---
  useEffect(() => {
    // This effect runs whenever the isOnDuty state or user changes
    if (isOnDuty && user && userRole === 'volunteer') {
      // User toggled ON
      console.log('Going on-duty. Starting location watch...');
      setStatus({ message: 'Going on-duty...', type: '' });

      locationWatchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const lat = latitude;
          const lng = longitude;
          
          // Calculate the geohash for the query
          const hash = geohashForLocation([lat, lng]);

          // Get the user's UID to use as the key
          const uid = auth.currentUser.uid;

          // Write location and geohash to the new table
          const volunteerLocationRef = ref(database, 'volunteer_locations/' + uid);
          set(volunteerLocationRef, {
            lat: lat,
            lng: lng,
            geohash: hash,
            updatedAt: Date.now()
          });
          setStatus({ message: 'You are on-duty and sharing your location.', type: 'success' });
        },
        (error) => {
          console.error("Error watching position:", error);
          setStatus({ message: 'Could not get location. Please enable GPS.', type: 'error' });
          setIsOnDuty(false); // Toggle off if we can't get location
        },
        { enableHighAccuracy: true }
      );
    } else {
      // User toggled OFF
      console.log('Going off-duty. Stopping location watch.');
      if (locationWatchIdRef.current) {
        navigator.geolocation.clearWatch(locationWatchIdRef.current);
        locationWatchIdRef.current = null;
      }
      
      // Remove their location from the database
      if (user) {
        const volunteerLocationRef = ref(database, 'volunteer_locations/' + user.uid);
        remove(volunteerLocationRef);
      }
    }

    // Cleanup function when component unmounts
    return () => {
      if (locationWatchIdRef.current) {
        navigator.geolocation.clearWatch(locationWatchIdRef.current);
      }
    };
  }, [isOnDuty, user, userRole]); // Dependencies for this effect

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ message: 'Saving...', type: '' });

    if (phoneNumber.length !== 10) {
      setStatus({ message: 'Please enter a valid 10-digit phone number.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      const userRef = ref(database, 'users/' + user.uid);
      await update(userRef, {
        phone: "+91" + phoneNumber,
        email: user.email 
      });
      setStatus({ message: 'Profile saved successfully!', type: 'success' });
    } catch (error) {
      console.error("Error saving profile:", error);
      setStatus({ message: 'Failed to save profile.', type: 'error' });
    }
    setLoading(false);
  };

  const handleBecomeVolunteer = async () => {
    if (!window.confirm("Are you sure you want to register as a volunteer? This means you may be alerted to nearby emergencies.")) {
      return;
    }
    
    setLoading(true);
    setStatus({ message: 'Registering as volunteer...', type: '' });
    try {
      const userRef = ref(database, 'users/' + user.uid);
      await update(userRef, { role: "volunteer" });
      setUserRole("volunteer");
      setStatus({ message: 'You are now registered as a volunteer!', type: 'success' });
    } catch (error) {
      console.error("Error registering volunteer:", error);
      setStatus({ message: 'Volunteer registration failed.', type: 'error' });
    }
    setLoading(false);
  };

  if (loading && !user) {
    return <div className="app-container" style={{ justifyContent: 'center' }}>Loading...</div>;
  }

  return (
    <div className="app-container">
      <Header />
      <form className="profile-form" onSubmit={handleSave}>
        <h1 className="title" style={{ fontSize: '1.8rem' }}>Your Profile</h1>
        
        <h2>Email (read-only)</h2>
        <input
          type="email"
          className="app-input"
          value={user ? user.email : ''}
          disabled
        />
        
        <h2>Phone Number</h2>
        <input
          type="tel"
          className="app-input"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="9876543210 (for alerts)"
          required
        />

        <button className="app-button primary-button" type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
        
        <p className={`status-message ${status.type === 'success' ? 'success' : status.type === 'error' ? 'error' : ''}`}>
          {status.message}
        </p>
      </form>

      {userRole === 'user' && (
        <div className="volunteer-form">
          <h1 className="title" style={{ fontSize: '1.5rem' }}>Join the Safety Network</h1>
          <p style={{ color: 'var(--text-light)', marginBottom: '1rem' }}>
            Help others in your community by registering as a trusted volunteer.
          </p>
          <button className="app-button white-button" onClick={handleBecomeVolunteer} disabled={loading}>
            Become a Volunteer
          </button>
        </div>
      )}

      {/* --- THIS BOX IS UPDATED --- */}
      {userRole === 'volunteer' && (
         <div className="volunteer-form" style={{ borderColor: 'var(--status-success)', borderWidth: '1px', borderStyle: 'solid', padding: '1.5rem' }}>
          <h1 className="title" style={{ fontSize: '1.5rem' }}>You are a Volunteer!</h1>
          
          {/* --- NEW TOGGLE SWITCH --- */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '1rem' }}>
            <label htmlFor="onDutyToggle" style={{ fontWeight: '600', fontSize: '1.1rem' }}>
              Go On-Duty:
            </label>
            <input 
              type="checkbox" 
              id="onDutyToggle"
              checked={isOnDuty}
              onChange={(e) => setIsOnDuty(e.target.checked)}
              style={{ width: '20px', height: '20px' }}
            />
          </div>
          {/* -------------------- */}
          
        </div>
      )}

      <Link to="/app" className="text-link" style={{ marginTop: '0.5rem', marginBottom: '2rem' }}>
        Back to App
      </Link>
    </div>
  );
}

export default Profile;