// require('dotenv').config();
// const express = require('express');
// const cors = require('cors');
// const twilio = require('twilio');
// const admin = require('firebase-admin');
// const { geohashQueryBounds, distanceBetween } = require('geofire-common');

// // --- Firebase Admin Initialization ---
// const serviceAccount = require('./serviceAccountKey.json');
// if (!process.env.FIREBASE_DATABASE_URL) {
//   console.error("ERROR: FIREBASE_DATABASE_URL is not set in your .env file.");
//   process.exit(1);
// }
// admin.initializeApp({
//   credential: admin.credential.cert(serviceAccount),
//   databaseURL: process.env.FIREBASE_DATABASE_URL
// });
// const db = admin.database();

// // --- Twilio Initialization ---
// const accountSid = process.env.TWILIO_ACCOUNT_SID;
// const authToken = process.env.TWILIO_AUTH_TOKEN;
// const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
// const client = new twilio(accountSid, authToken);

// // --- NEW: Dynamic Radius Search Function ---
// // We will search these radii in order, in kilometers.
// const radiiToSearch = [2, 10, 25]; 

// async function findNearbyVolunteers(victimLocation) {
//   let nearbyVolunteers = [];
  
//   for (const radiusInKm of radiiToSearch) {
//     console.log(`--- Searching within ${radiusInKm}km radius...`);
    
//     const radiusInM = radiusInKm * 1000;
//     const bounds = geohashQueryBounds(victimLocation, radiusInM);
    
//     const promises = bounds.map((b) => {
//       const q = db.ref('volunteer_locations')
//         .orderByChild('geohash')
//         .startAt(b[0])
//         .endAt(b[1]);
//       return q.once('value');
//     });

//     const snapshots = await Promise.all(promises);
//     const potentialVolunteers = [];

//     snapshots.forEach((snap) => {
//       snap.forEach((child) => {
//         const volunteerUid = child.key;
//         const location = child.val();
        
//         // Check if they are *actually* within the circle
//         const distanceInM = distanceBetween([location.lat, location.lng], victimLocation);
//         if (distanceInM <= radiusInM) {
//           potentialVolunteers.push({
//             uid: volunteerUid,
//             location: [location.lat, location.lng],
//             distance: distanceInM
//           });
//         }
//       });
//     });

//     if (potentialVolunteers.length > 0) {
//       console.log(`Found ${potentialVolunteers.length} volunteers in this radius.`);
//       nearbyVolunteers = potentialVolunteers;
//       // We found people, so we stop searching bigger circles
//       break; 
//     }
//   }
  
//   return nearbyVolunteers;
// }
// // --- End of new function ---

// const app = express();
// app.use(cors());
// app.use(express.json());

// app.post('/api/sos', async (req, res) => {
//   const { latitude, longitude } = req.body;
//   const victimLocation = [latitude, longitude];

//   if (!latitude || !longitude) {
//     return res.status(400).json({ error: 'Location data is required.' });
//   }

//   // --- Phase 1: Find Nearby Volunteers (now uses our new function) ---
//   console.log('SOS received. Finding nearby volunteers...');
//   const nearbyVolunteers = await findNearbyVolunteers(victimLocation);
  
//   console.log(`Total found: ${nearbyVolunteers.length} volunteers.`);

//   // --- Phase 2: Get Phone Numbers & Send Alerts ---
//   if (nearbyVolunteers.length === 0) {
//     return res.status(200).json({ success: true, message: 'SOS sent, but no nearby volunteers found.' });
//   }

//   const phonePromises = nearbyVolunteers.map(vol => 
//     db.ref(`users/${vol.uid}/phone`).once('value')
//   );
  
//   const phoneSnapshots = await Promise.all(phonePromises);
//   const phoneNumbers = phoneSnapshots.map(snap => snap.val()).filter(phone => phone);

//   console.log(`Sending alerts to these numbers: ${phoneNumbers.join(', ')}`);

//     // --- THIS IS THE CORRECTED LINE ---
//   const victimMapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
//   // ---------------------------------
//   const alertMessage = `EMERGENCY ALERT! A SafeHer user needs help near you. Victim's location: ${victimMapsLink}`;

//   const alertPromises = phoneNumbers.map(number => {
//     return client.messages.create({
//       to: number,
//       from: twilioPhoneNumber,
//       body: alertMessage
//     }).then(msg => console.log(`Alert sent to ${number}`))
//       .catch(err => console.error(`Failed to send to ${number}:`, err.message));
//   });

//   await Promise.all(alertPromises);
  
//   res.status(200).json({ success: true, message: 'SOS alert sent to all nearby volunteers!' });
// });

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => {
//   console.log(`Backend server is running on port ${PORT}`);
// });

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
const realtimeDB = admin.database();
const firestore = admin.firestore();

// --- Twilio Initialization ---
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const client = new twilio(accountSid, authToken);

// --- NEW: Dynamic Radius Search Function ---
const radiiToSearch = [2, 10, 25];

async function findNearbyVolunteers(victimLocation) {
  let nearbyVolunteers = [];

  for (const radiusInKm of radiiToSearch) {
    console.log(`--- Searching within ${radiusInKm}km radius...`);

    const radiusInM = radiusInKm * 1000;
    const bounds = geohashQueryBounds(victimLocation, radiusInM);

    const promises = bounds.map((b) => {
      const q = realtimeDB.ref("volunteer_locations")
        .orderByChild("geohash")
        .startAt(b[0])
        .endAt(b[1]);
      return q.once("value");
    });

    const snapshots = await Promise.all(promises);

    const potentialVolunteers = [];

    for (const snap of snapshots) {
      snap.forEach((child) => {
        const volunteerUid = child.key;
        const location = child.val();

        // Skip if no location
        if (!location) return;

        const distanceInM = distanceBetween(
          [location.lat, location.lng],
          victimLocation
        );

        if (distanceInM <= radiusInM) {
          potentialVolunteers.push({
            uid: volunteerUid,
            distance: distanceInM,
          });
        }
      });
    }

    if (potentialVolunteers.length > 0) {
      nearbyVolunteers = potentialVolunteers;
      break;
    }
  }

  // 🔥 Filter by onDuty = true
  const finalList = [];
  for (const vol of nearbyVolunteers) {
    const onDutySnap = await realtimeDB.ref(`users/${vol.uid}/onDuty`).once("value");
    const isOnDuty = onDutySnap.val();

    if (isOnDuty === true) {
      finalList.push(vol);
    }
  }

  console.log("Filtered on-duty volunteers:", finalList);

  return finalList;
}

// --- End of search function ---

const app = express();
app.use(cors());
app.use(express.json());

// ================================================
//      EMERGENCY CONTACTS (ADD / GET / DELETE)
// ================================================

// 1️⃣ ADD EMERGENCY CONTACT
app.post("/api/emergency/add", async (req, res) => {
  const { uid, name, phone } = req.body;

  if (!uid || !name || !phone) {
    return res.status(400).json({ error: "uid, name, phone required" });
  }

  try {
    const userRef = firestore.collection("users").doc(uid);

    await userRef.set(
      {
        emergencyContacts: admin.firestore.FieldValue.arrayUnion({
          id: Date.now().toString(),
          name,
          phone,
        }),
      },
      { merge: true }
    );

    return res.json({ success: true, message: "Contact added" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not add contact" });
  }
});

// 2️⃣ GET ALL EMERGENCY CONTACTS
app.get("/api/emergency/get/:uid", async (req, res) => {
  const uid = req.params.uid;

  try {
    const docSnap = await firestore.collection("users").doc(uid).get();
    const data = docSnap.data() || {};

    return res.json({
      success: true,
      contacts: data.emergencyContacts || [],
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

// 3️⃣ DELETE EMERGENCY CONTACT
app.post("/api/emergency/delete", async (req, res) => {
  const { uid, contactId } = req.body;

  if (!uid || !contactId) {
    return res.status(400).json({ error: "uid + contactId required" });
  }

  try {
    const userRef = firestore.collection("users").doc(uid);
    const userDoc = await userRef.get();
    const userData = userDoc.data() || {};

    const updatedContacts = (userData.emergencyContacts || []).filter(
      (c) => c.id !== contactId
    );

    await userRef.update({ emergencyContacts: updatedContacts });

    return res.json({ success: true, message: "Contact deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Delete error" });
  }
});

// ================================================
//               SOS ENDPOINT
// ================================================
app.post('/api/sos', async (req, res) => {
  const { uid, latitude, longitude } = req.body;
  const victimLocation = [latitude, longitude];

  if (!uid || !latitude || !longitude) {
    return res.status(400).json({ error: 'uid, latitude & longitude are required.' });
  }

  // -----------------------------------------
  // 1️⃣  Find Nearby Volunteers
  // -----------------------------------------
  console.log('SOS received. Finding nearby volunteers...');
  const nearbyVolunteers = await findNearbyVolunteers(victimLocation);

  console.log(`Total found: ${nearbyVolunteers.length} volunteers.`);

  // -----------------------------------------
  // 2️⃣  Get Volunteer Phone Numbers
  // -----------------------------------------
  const phonePromises = nearbyVolunteers.map(async (vol) => {
  const phoneSnap = await realtimeDB.ref(`users/${vol.uid}/phone`).once("value");
  const phone = phoneSnap.val();

  // Must be a valid +91 number
  if (!phone || !phone.startsWith("+91")) return null;

  return phone;
});


  const volunteerPhoneNumbers = (await Promise.all(phonePromises))
  .filter((phone) => phone); // remove nulls

  const mapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
  const volunteerMessage =
    `🚨 EMERGENCY ALERT!\nA SafeHer user needs help.\nLocation: ${mapsLink}`;

  // -----------------------------------------
  // 3️⃣  Send SMS to Volunteers
  // -----------------------------------------
  console.log("Sending SMS to volunteers:", volunteerPhoneNumbers);

  const volunteerSMS = volunteerPhoneNumbers.map(number =>
    client.messages.create({
      body: volunteerMessage,
      from: twilioPhoneNumber,
      to: number
    })
  );

  await Promise.all(volunteerSMS);

  // -----------------------------------------
  // 4️⃣  NEW — Send SMS to User’s Emergency Contacts
  // -----------------------------------------
  console.log("Fetching emergency contacts for:", uid);

  const userDoc = await firestore.collection("users").doc(uid).get();
  const userData = userDoc.data() || {};
  const emergencyContacts = userData.emergencyContacts || [];

  if (emergencyContacts.length > 0) {
    console.log("Sending SMS to emergency contacts:", emergencyContacts);

    const emergencyMessage =
      `🚨 SOS ALERT from SafeHer!\nYour contact triggered SOS.\nLocation: ${mapsLink}`;

    const emergencySMS = emergencyContacts.map(c =>
      client.messages.create({
        body: emergencyMessage,
        from: twilioPhoneNumber,
        to: c.phone
      })
    );

    await Promise.all(emergencySMS);
  } else {
    console.log("No emergency contacts saved.");
  }

  // -----------------------------------------
  // 5️⃣  Final Response
  // -----------------------------------------
  res.status(200).json({
    success: true,
    message: "SOS sent to volunteers and emergency contacts!"
  });
});


// ----------------------------------------------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend server is running on port ${PORT}`);
});
