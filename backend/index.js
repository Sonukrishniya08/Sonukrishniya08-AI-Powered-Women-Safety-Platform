require('dotenv').config();
const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
const admin = require('firebase-admin');
const { geohashQueryBounds, distanceBetween } = require('geofire-common');

// --- Firebase Admin Initialization ---
const serviceAccount = require('./serviceAccountKey.json');
if (!process.env.FIREBASE_DATABASE_URL) {
  console.error("ERROR: FIREBASE_DATABASE_URL is not set in your .env file.");
  process.exit(1);
}
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});
const db = admin.database();

// --- Twilio Initialization ---
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const client = new twilio(accountSid, authToken);

// --- NEW: Dynamic Radius Search Function ---
// We will search these radii in order, in kilometers.
const radiiToSearch = [2, 10, 25]; 

async function findNearbyVolunteers(victimLocation) {
  let nearbyVolunteers = [];
  
  for (const radiusInKm of radiiToSearch) {
    console.log(`--- Searching within ${radiusInKm}km radius...`);
    
    const radiusInM = radiusInKm * 1000;
    const bounds = geohashQueryBounds(victimLocation, radiusInM);
    
    const promises = bounds.map((b) => {
      const q = db.ref('volunteer_locations')
        .orderByChild('geohash')
        .startAt(b[0])
        .endAt(b[1]);
      return q.once('value');
    });

    const snapshots = await Promise.all(promises);
    const potentialVolunteers = [];

    snapshots.forEach((snap) => {
      snap.forEach((child) => {
        const volunteerUid = child.key;
        const location = child.val();
        
        // Check if they are *actually* within the circle
        const distanceInM = distanceBetween([location.lat, location.lng], victimLocation);
        if (distanceInM <= radiusInM) {
          potentialVolunteers.push({
            uid: volunteerUid,
            location: [location.lat, location.lng],
            distance: distanceInM
          });
        }
      });
    });

    if (potentialVolunteers.length > 0) {
      console.log(`Found ${potentialVolunteers.length} volunteers in this radius.`);
      nearbyVolunteers = potentialVolunteers;
      // We found people, so we stop searching bigger circles
      break; 
    }
  }
  
  return nearbyVolunteers;
}
// --- End of new function ---

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/sos', async (req, res) => {
  const { latitude, longitude } = req.body;
  const victimLocation = [latitude, longitude];

  if (!latitude || !longitude) {
    return res.status(400).json({ error: 'Location data is required.' });
  }

  // --- Phase 1: Find Nearby Volunteers (now uses our new function) ---
  console.log('SOS received. Finding nearby volunteers...');
  const nearbyVolunteers = await findNearbyVolunteers(victimLocation);
  
  console.log(`Total found: ${nearbyVolunteers.length} volunteers.`);

  // --- Phase 2: Get Phone Numbers & Send Alerts ---
  if (nearbyVolunteers.length === 0) {
    return res.status(200).json({ success: true, message: 'SOS sent, but no nearby volunteers found.' });
  }

  const phonePromises = nearbyVolunteers.map(vol => 
    db.ref(`users/${vol.uid}/phone`).once('value')
  );
  
  const phoneSnapshots = await Promise.all(phonePromises);
  const phoneNumbers = phoneSnapshots.map(snap => snap.val()).filter(phone => phone);

  console.log(`Sending alerts to these numbers: ${phoneNumbers.join(', ')}`);

    // --- THIS IS THE CORRECTED LINE ---
  const victimMapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
  // ---------------------------------
  const alertMessage = `EMERGENCY ALERT! A SafeHer user needs help near you. Victim's location: ${victimMapsLink}`;

  const alertPromises = phoneNumbers.map(number => {
    return client.messages.create({
      to: number,
      from: twilioPhoneNumber,
      body: alertMessage
    }).then(msg => console.log(`Alert sent to ${number}`))
      .catch(err => console.error(`Failed to send to ${number}:`, err.message));
  });

  await Promise.all(alertPromises);
  
  res.status(200).json({ success: true, message: 'SOS alert sent to all nearby volunteers!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend server is running on port ${PORT}`);
});