// import React, { useState, useEffect, useRef, useCallback } from "react";
// import axios from "axios";
// import { useNavigate } from "react-router-dom";

// import { storage, database, firestore } from "./firebase";
// import {
//   ref as storageRef,
//   uploadBytes,
//   getDownloadURL,
// } from "firebase/storage";
// import { ref as databaseRef, set } from "firebase/database";
// import {
//   collection,
//   addDoc,
//   updateDoc,
//   doc,
//   arrayUnion,
// } from "firebase/firestore";

// import Header from "./Header";
// import FakeCall from "./FakeCall";

// import ringtoneAudio from "./assets/ringtone.mp3";
// import conversationAudio from "./assets/conversation.mp3";

// const SpeechRecognition =
//   window.SpeechRecognition || window.webkitSpeechRecognition;

// function App() {
//   const navigate = useNavigate();

//   const [isLoading, setIsLoading] = useState(false);
//   const [status, setStatus] = useState({
//     message: "Say 'Help me' or press SOS.",
//     type: "",
//   });
//   const [isTracking, setIsTracking] = useState(false);
//   const [sessionId, setSessionId] = useState(null);

//   const [showFakeCall, setShowFakeCall] = useState(false);

//   const videoRef = useRef(null);
//   const canvasRef = useRef(null);

//   const recognitionRef = useRef(null);
//   const commandTriggeredRef = useRef(false);
//   const locationWatchIdRef = useRef(null);

//   // Media / Evidence refs
//   const mediaStreamRef = useRef(null);
//   const imageIntervalRef = useRef(null);
//   const audioRecorderRef = useRef(null);
//   const audioChunksRef = useRef([]);
//   const evidenceDocIdRef = useRef(null);
//   const videoRecordedRef = useRef(false);

//   // -----------------------------------------------------------
//   // PERMISSIONS ON SITE LOAD (camera + mic + audio unlock + speech)
//   // -----------------------------------------------------------
//   useEffect(() => {
//     async function askAllPermissions() {
//       try {
//         console.log("Requesting permissions…");

//         // Camera + Mic
//         const stream = await navigator.mediaDevices.getUserMedia({
//           video: true,
//           audio: true,
//         });

//         mediaStreamRef.current = stream;
//         if (videoRef.current) videoRef.current.srcObject = stream;

//         console.log("Camera + Mic allowed.");

//         // Unlock autoplay audio
//         const unlock = new Audio();
//         await unlock.play().catch(() => {});
//         unlock.pause();

//         console.log("Audio autoplay unlocked.");

//         // Enable speech recognition
//         startSpeechRecognition();

//         setStatus({ message: "Say 'Help me' or press SOS.", type: "" });
//       } catch (err) {
//         console.error("Permission denied:", err);
//         setStatus({
//           message: "Please enable Camera & Microphone permissions.",
//           type: "error",
//         });
//       }
//     }

//     askAllPermissions();
//   }, []);

//   // -----------------------------------------------------------
//   // SPEECH RECOGNITION (trigger SOS by "help me")
//   // -----------------------------------------------------------
//   function startSpeechRecognition() {
//     if (!SpeechRecognition) {
//       console.log("SpeechRecognition not supported");
//       return;
//     }

//     if (recognitionRef.current) return;

//     const rec = new SpeechRecognition();
//     recognitionRef.current = rec;

//     rec.continuous = true;
//     rec.interimResults = true;
//     rec.lang = "en-US";

//     rec.onresult = (e) => {
//       const text = Array.from(e.results)
//         .map((r) => r[0].transcript)
//         .join("")
//         .toLowerCase();

//       console.log("Heard:", text);

//       if (
//         text.includes("help me") &&
//         !isLoading &&
//         !commandTriggeredRef.current
//       ) {
//         console.log("VOICE SOS TRIGGERED");
//         commandTriggeredRef.current = true;
//         handleSOSClick();
//       }
//     };

//     rec.onerror = (e) => console.log("Speech error:", e.error);

//     rec.onend = () => {
//       try {
//         rec.start();
//       } catch {}
//     };

//     try {
//       rec.start();
//     } catch {}
//   }

//   // -----------------------------------------------------------
//   // FAKE CALL
//   // -----------------------------------------------------------
//   const triggerFakeCall = () => {
//     console.log("Scheduling fake call…");

//     setStatus({ message: "Fake call will start in 10 seconds…", type: "" });

//     const unlock1 = new Audio(ringtoneAudio);
//     const unlock2 = new Audio(conversationAudio);

//     Promise.all([
//       unlock1.play().catch(() => {}),
//       unlock2.play().catch(() => {}),
//     ]).then(() => {
//       unlock1.pause();
//       unlock2.pause();
//       unlock1.currentTime = 0;
//       unlock2.currentTime = 0;

//       setTimeout(() => {
//         setShowFakeCall(true);
//         setStatus({ message: "Say 'Help Me' to trigger SOS.", type: "" });
//       }, 10000);
//     });
//   };

//   const handleEndCall = () => setShowFakeCall(false);

//   // -----------------------------------------------------------
//   // CAPTURE SINGLE IMAGE (used inside evidence loop)
//   // -----------------------------------------------------------
//   const captureImageToStorage = () => {
//     return new Promise(async (resolve, reject) => {
//       const video = videoRef.current;
//       const canvas = canvasRef.current;
//       if (!video || !canvas) return reject("Camera not ready");

//       const capture = () => {
//         canvas.width = video.videoWidth || 640;
//         canvas.height = video.videoHeight || 480;

//         const ctx = canvas.getContext("2d");
//         ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

//         canvas.toBlob(
//           async (blob) => {
//             if (!blob) return reject("Screenshot failed");
//             try {
//               const fileName = `evidence_image_${Date.now()}.jpg`;
//               const sRef = storageRef(storage, `evidence/${fileName}`);
//               await uploadBytes(sRef, blob);
//               const url = await getDownloadURL(sRef);
//               resolve(url);
//             } catch (err) {
//               reject(err);
//             }
//           },
//           "image/jpeg",
//           0.75
//         );
//       };

//       if (video.readyState >= 3) capture();
//       else video.onloadeddata = capture;
//     });
//   };

//   // -----------------------------------------------------------
//   // IMAGE LOOP (every 3 seconds)
//   // -----------------------------------------------------------
//   const startImageCaptureLoop = (evDocId) => {
//     if (!evDocId) return;

//     const evDocRef = doc(firestore, "evidences", evDocId);

//     const snapImage = async () => {
//       try {
//         const url = await captureImageToStorage();
//         await updateDoc(evDocRef, {
//           images: arrayUnion({
//             url,
//             capturedAt: new Date().toISOString(),
//           }),
//         });
//         console.log("Captured image:", url);
//       } catch (err) {
//         console.error(err);
//       }
//     };

//     snapImage();
//     imageIntervalRef.current = setInterval(snapImage, 3000);
//   };

//   // -----------------------------------------------------------
//   // VIDEO (3 second clip)
//   // -----------------------------------------------------------
//   const startShortVideoRecording = (evDocId) => {
//     if (!mediaStreamRef.current || !evDocId || videoRecordedRef.current)
//       return;

//     videoRecordedRef.current = true;

//     const evDocRef = doc(firestore, "evidences", evDocId);

//     const recorder = new MediaRecorder(mediaStreamRef.current, {
//       mimeType: "video/webm",
//     });

//     const chunks = [];

//     recorder.ondataavailable = (e) => chunks.push(e.data);

//     recorder.onstop = async () => {
//       const blob = new Blob(chunks, { type: "video/webm" });

//       const fileName = `evidence_video_${Date.now()}.webm`;
//       const sRef = storageRef(storage, `evidence/${fileName}`);
//       await uploadBytes(sRef, blob);
//       const url = await getDownloadURL(sRef);

//       await updateDoc(evDocRef, {
//         video: {
//           url,
//           recordedAt: new Date().toISOString(),
//         },
//       });

//       console.log("Video stored:", url);
//     };

//     recorder.start();
//     setTimeout(() => recorder.stop(), 3000);
//   };

//   // -----------------------------------------------------------
//   // AUDIO RECORDING
//   // -----------------------------------------------------------
//   const startAudioRecording = (evDocId) => {
//     if (!mediaStreamRef.current || !evDocId) return;

//     audioChunksRef.current = [];

//     const audioStream = new MediaStream(
//       mediaStreamRef.current.getAudioTracks()
//     );

//     const recorder = new MediaRecorder(audioStream, {
//       mimeType: "audio/webm",
//     });

//     const evDocRef = doc(firestore, "evidences", evDocId);

//     recorder.ondataavailable = (e) => {
//       if (e.data.size > 0) audioChunksRef.current.push(e.data);
//     };

//     recorder.onstop = async () => {
//       const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });

//       const fileName = `evidence_audio_${Date.now()}.webm`;
//       const sRef = storageRef(storage, `evidence/${fileName}`);
//       await uploadBytes(sRef, blob);
//       const url = await getDownloadURL(sRef);

//       await updateDoc(evDocRef, {
//         audio: {
//           url,
//           recordedAt: new Date().toISOString(),
//         },
//       });

//       console.log("Audio stored:", url);
//     };

//     audioRecorderRef.current = recorder;
//     recorder.start();
//   };

//   // -----------------------------------------------------------
//   // EVIDENCE DOCUMENT CREATE + START CAPTURES
//   // -----------------------------------------------------------
//   const startEvidenceCollection = async (sessionId, lat, lng) => {
//     const evCol = collection(firestore, "evidences");

//     const evDoc = await addDoc(evCol, {
//       sessionId,
//       createdAt: new Date().toISOString(),
//       startLocation: { lat, lng },
//       images: [],
//       video: null,
//       audio: null,
//     });

//     const evDocId = evDoc.id;
//     evidenceDocIdRef.current = evDocId;
//     videoRecordedRef.current = false;

//     startImageCaptureLoop(evDocId);
//     startShortVideoRecording(evDocId);
//     startAudioRecording(evDocId);
//   };

//   // -----------------------------------------------------------
//   // STOP EVERYTHING
//   // -----------------------------------------------------------
//   const stopLocationWatch = () => {
//     if (locationWatchIdRef.current)
//       navigator.geolocation.clearWatch(locationWatchIdRef.current);

//     if (imageIntervalRef.current) clearInterval(imageIntervalRef.current);

//     if (audioRecorderRef.current) {
//       try {
//         audioRecorderRef.current.stop();
//       } catch {}
//     }

//     setIsTracking(false);
//     setStatus({ message: "Stopped.", type: "" });

//     setTimeout(
//       () => setStatus({ message: "Say 'Help me' or press SOS.", type: "" }),
//       2000
//     );
//   };

//   // -----------------------------------------------------------
//   // SEND ALERT (backend)
//   // -----------------------------------------------------------
//   const sendAlert = useCallback(
//     async (lat, lng) => {
//       try {
//         await captureImageToStorage();

//         await axios.post("http://localhost:5000/api/sos", {
//           latitude: lat,
//           longitude: lng,
//         });

//         setStatus({ message: "SOS Sent!", type: "success" });
//       } catch (err) {
//         console.error(err);
//         setStatus({ message: "SOS failed.", type: "error" });
//       } finally {
//         setIsLoading(false);
//         commandTriggeredRef.current = false;
//       }
//     },
//     []
//   );

//   // -----------------------------------------------------------
//   // TRIGGER SOS
//   // -----------------------------------------------------------
//   const handleSOSClick = () => {
//     if (isLoading) return;

//     setIsLoading(true);
//     setStatus({ message: "Locating…", type: "" });

//     navigator.geolocation.getCurrentPosition(
//       async (pos) => {
//         const { latitude, longitude } = pos.coords;

//         const id = Date.now().toString();
//         setSessionId(id);
//         setIsTracking(true);

//         await startEvidenceCollection(id, latitude, longitude);

//         locationWatchIdRef.current = navigator.geolocation.watchPosition(
//           (p) => {
//             const { latitude, longitude } = p.coords;
//             set(databaseRef(database, `sessions/${id}`), {
//               lat: latitude,
//               lng: longitude,
//               timestamp: Date.now(),
//             });
//           },
//           () => {},
//           { enableHighAccuracy: true }
//         );

//         sendAlert(latitude, longitude);
//       },
//       () => {
//         setStatus({ message: "Location unavailable.", type: "error" });
//         setIsLoading(false);
//       }
//     );
//   };

//   // -----------------------------------------------------------
//   // OPEN LIVE MAP
//   // -----------------------------------------------------------
//   const openMap = () => {
//     if (!sessionId)
//       return setStatus({ message: "Start SOS first.", type: "error" });

//     navigate(`/track/${sessionId}`);
//   };

//   // -----------------------------------------------------------
//   // UI
//   // -----------------------------------------------------------
//   return (
//     <div className="app-shell">
//       <Header />

//       <div className="app-container">
//         <main className="app-main">
//           {/* SOS */}
//           <section className="hero-card">
//             <div className="hero-top-row">
//               <div className="hero-text-group">
//                 <p className="hero-title">Instant SOS</p>
//                 <p className="hero-subtitle">
//                   Say “Help me” or press SOS to alert volunteers and record
//                   evidence.
//                 </p>
//               </div>

//               <div className="hero-sos-wrapper">
//                 {!isTracking ? (
//                   <button
//                     className="sos-button"
//                     disabled={isLoading}
//                     onClick={handleSOSClick}
//                   >
//                     SOS
//                   </button>
//                 ) : (
//                   <button className="stop-button" onClick={stopLocationWatch}>
//                     Stop
//                   </button>
//                 )}
//               </div>
//             </div>

//             <p className={`status-message ${status.type}`}>{status.message}</p>
//           </section>

//           {/* Features */}
//           <section>
//             <div className="feature-grid">
//               <div className="feature-card" onClick={openMap}>
//                 <div className="feature-card-header">
//                   <div>
//                     <div className="feature-title">Live Map</div>
//                     <div className="feature-subtitle">Track your path</div>
//                   </div>
//                   <div className="feature-icon-badge">📍</div>
//                 </div>
//                 <span className="feature-pill">Location</span>
//               </div>

//               <div className="feature-card" onClick={triggerFakeCall}>
//                 <div className="feature-card-header">
//                   <div>
//                     <div className="feature-title">Fake Call</div>
//                     <div className="feature-subtitle">Escape danger</div>
//                   </div>
//                   <div className="feature-icon-badge">📞</div>
//                 </div>
//                 <span className="feature-pill">Safety</span>
//               </div>

//               <div className="feature-card" onClick={() => navigate("/ai")}>
//                 <div className="feature-card-header">
//                   <div>
//                     <div className="feature-title">AI Help</div>
//                     <div className="feature-subtitle">Ask questions</div>
//                   </div>
//                   <div className="feature-icon-badge">🤖</div>
//                 </div>
//                 <span className="feature-pill">OpenAI</span>
//               </div>

//               <div className="feature-card">
//                 <div className="feature-card-header">
//                   <div>
//                     <div className="feature-title">Safe Places</div>
//                     <div className="feature-subtitle">Nearby help</div>
//                   </div>
//                   <div className="feature-icon-badge">🛟</div>
//                 </div>
//                 <span className="feature-pill">Coming Soon</span>
//               </div>
//             </div>
//           </section>

//           {/* Contacts */}
//           <section>
//             <p className="section-title">Quick Contacts</p>
//             <div className="contacts-row">
//               <button
//                 className="contact-chip"
//                 onClick={() => (window.location.href = "tel:112")}
//               >
//                 <span>Police</span>
//                 <span>🚓</span>
//               </button>
//               <button
//                 className="contact-chip"
//                 onClick={() => (window.location.href = "tel:108")}
//               >
//                 <span>Ambulance</span>
//                 <span>🚑</span>
//               </button>
//               <button
//                 className="contact-chip"
//                 onClick={() => (window.location.href = "tel:101")}
//               >
//                 <span>Fire</span>
//                 <span>🚒</span>
//               </button>
//             </div>
//           </section>
//         </main>

//         {/* Bottom nav */}
//         <nav className="bottom-nav">
//           <div
//             className="bottom-nav-item active"
//             onClick={() => navigate("/app")}
//           >
//             <span>🏠</span>
//             <small>Home</small>
//           </div>
//           <div className="bottom-nav-item" onClick={openMap}>
//             <span>🗺️</span>
//             <small>Map</small>
//           </div>
//           <div className="bottom-nav-item" onClick={() => navigate("/profile")}>
//             <span>👤</span>
//             <small>Profile</small>
//           </div>
//           <div className="bottom-nav-item" onClick={() => navigate("/settings")}>
//             <span>⚙️</span>
//             <small>Settings</small>
//           </div>
//         </nav>
//       </div>

//       {/* Hidden camera */}
//       <video
//         ref={videoRef}
//         autoPlay
//         muted
//         playsInline
//         style={{
//           position: "absolute",
//           opacity: 0,
//           width: 1,
//           height: 1,
//           pointerEvents: "none",
//         }}
//       />

//       <canvas ref={canvasRef} style={{ display: "none" }} />

//       {showFakeCall && <FakeCall onEndCall={handleEndCall} />}
//     </div>
//   );
// }

// export default App;



import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import { storage, database, firestore ,auth } from "./firebase";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";
import { ref as databaseRef, set,update,
  onValue } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  arrayUnion,
} from "firebase/firestore";

import Header from "./Header";
import FakeCall from "./FakeCall";

import ringtoneAudio from "./assets/ringtone.mp3";
import conversationAudio from "./assets/conversation.mp3";

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

function App() {
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState({
    message: "Say 'Help me' or press SOS.",
    type: "",
  });
  const [isTracking, setIsTracking] = useState(false);
  const [sessionId, setSessionId] = useState(null);
 
  const [showFakeCall, setShowFakeCall] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const recognitionRef = useRef(null);
  const commandTriggeredRef = useRef(false);
  const locationWatchIdRef = useRef(null);

    // ---- Periodic Safety Check ----
  const [safeWord, setSafeWord] = useState("");
  const [safetyEnabled, setSafetyEnabled] = useState(false);

  const [showCheckModal, setShowCheckModal] = useState(false);
  const [checkInput, setCheckInput] = useState("");
  const [checkError, setCheckError] = useState("");

  const [showEditModal, setShowEditModal] = useState(false);
  const [editOld, setEditOld] = useState("");
  const [editNew, setEditNew] = useState("");
  const [editConfirm, setEditConfirm] = useState("");
  const [editError, setEditError] = useState("");

  const safetyTimerRef = useRef(null);    // 5-min timer
  const autoSosTimerRef = useRef(null);   // 10-min timer
  const modalOpenRef = useRef(false);     // modal open hai ya nahi


  // Media / Evidence refs
  const mediaStreamRef = useRef(null);
  const imageIntervalRef = useRef(null);
  const audioRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const evidenceDocIdRef = useRef(null);
  const videoRecordedRef = useRef(false);

  // -----------------------------------------------------------
  // PERMISSIONS ON SITE LOAD (camera + mic + audio unlock + speech)
  // -----------------------------------------------------------
  useEffect(() => {
    async function askAllPermissions() {
      try {
        console.log("Requesting permissions…");

        // Camera + Mic
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        mediaStreamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;

        console.log("Camera + Mic allowed.");

        // Unlock autoplay audio
        const unlock = new Audio();
        await unlock.play().catch(() => {});
        unlock.pause();

        console.log("Audio autoplay unlocked.");

        // Enable speech recognition
        startSpeechRecognition();

        setStatus({ message: "Say 'Help me' or press SOS.", type: "" });
      } catch (err) {
        console.error("Permission denied:", err);
        setStatus({
          message: "Please enable Camera & Microphone permissions.",
          type: "error",
        });
      }
    }

    askAllPermissions();
  }, []);

  // -----------------------------------------------------------
  // LOAD safeWord & safetyEnabled from Realtime DB
  // -----------------------------------------------------------
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) return;

      const uRef = databaseRef(database, "users/" + firebaseUser.uid);
      onValue(uRef, (snap) => {
        const data = snap.val() || {};
        if (data.safeWord) {
          setSafeWord(data.safeWord);
        } else {
          setSafeWord("");
        }

        if (typeof data.safetyEnabled === "boolean") {
          setSafetyEnabled(data.safetyEnabled);
        } else {
          setSafetyEnabled(false);
        }
      });
    });

    return () => unsubscribe();
  }, []);


  // -----------------------------------------------------------
  // SPEECH RECOGNITION (trigger SOS by "help me")
  // -----------------------------------------------------------
  function startSpeechRecognition() {
    if (!SpeechRecognition) {
      console.log("SpeechRecognition not supported");
      return;
    }

    if (recognitionRef.current) return;

    const rec = new SpeechRecognition();
    recognitionRef.current = rec;

    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (e) => {
      const text = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("")
        .toLowerCase();

      console.log("Heard:", text);

      if (
        text.includes("help me") &&
        !isLoading &&
        !commandTriggeredRef.current
      ) {
        console.log("VOICE SOS TRIGGERED");
        commandTriggeredRef.current = true;
        handleSOSClick();
      }
    };

    rec.onerror = (e) => console.log("Speech error:", e.error);

    rec.onend = () => {
      try {
        rec.start();
      } catch {}
    };

    try {
      rec.start();
    } catch {}
  }

  // -----------------------------------------------------------
  // FAKE CALL
  // -----------------------------------------------------------
  const triggerFakeCall = () => {
    console.log("Scheduling fake call…");

    setStatus({ message: "Fake call will start in 10 seconds…", type: "" });

    const unlock1 = new Audio(ringtoneAudio);
    const unlock2 = new Audio(conversationAudio);

    Promise.all([
      unlock1.play().catch(() => {}),
      unlock2.play().catch(() => {}),
    ]).then(() => {
      unlock1.pause();
      unlock2.pause();
      unlock1.currentTime = 0;
      unlock2.currentTime = 0;

      setTimeout(() => {
        setShowFakeCall(true);
        setStatus({ message: "Say 'Help Me' to trigger SOS.", type: "" });
      }, 10000);
    });
  };

  const handleEndCall = () => setShowFakeCall(false);

  // -----------------------------------------------------------
  // CAPTURE SINGLE IMAGE (used inside evidence loop)
  // -----------------------------------------------------------
  const captureImageToStorage = () => {
    return new Promise(async (resolve, reject) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return reject("Camera not ready");

      const capture = () => {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          async (blob) => {
            if (!blob) return reject("Screenshot failed");
            try {
              const fileName = `evidence_image_${Date.now()}.jpg`;
              const sRef = storageRef(storage, `evidence/${fileName}`);
              await uploadBytes(sRef, blob);
              const url = await getDownloadURL(sRef);
              resolve(url);
            } catch (err) {
              reject(err);
            }
          },
          "image/jpeg",
          0.75
        );
      };

      if (video.readyState >= 3) capture();
      else video.onloadeddata = capture;
    });
  };

  // -----------------------------------------------------------
  // IMAGE LOOP (every 3 seconds)
  // -----------------------------------------------------------
  const startImageCaptureLoop = (evDocId) => {
    if (!evDocId) return;

    const evDocRef = doc(firestore, "evidences", evDocId);

    const snapImage = async () => {
      try {
        const url = await captureImageToStorage();
        await updateDoc(evDocRef, {
          images: arrayUnion({
            url,
            capturedAt: new Date().toISOString(),
          }),
        });
        console.log("Captured image:", url);
      } catch (err) {
        console.error(err);
      }
    };

    snapImage();
    imageIntervalRef.current = setInterval(snapImage, 3000);
  };

  // -----------------------------------------------------------
  // VIDEO (3 second clip)
  // -----------------------------------------------------------
  const startShortVideoRecording = (evDocId) => {
    if (!mediaStreamRef.current || !evDocId || videoRecordedRef.current)
      return;

    videoRecordedRef.current = true;

    const evDocRef = doc(firestore, "evidences", evDocId);

    const recorder = new MediaRecorder(mediaStreamRef.current, {
      mimeType: "video/webm",
    });

    const chunks = [];

    recorder.ondataavailable = (e) => chunks.push(e.data);

    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: "video/webm" });

      const fileName = `evidence_video_${Date.now()}.webm`;
      const sRef = storageRef(storage, `evidence/${fileName}`);
      await uploadBytes(sRef, blob);
      const url = await getDownloadURL(sRef);

      await updateDoc(evDocRef, {
        video: {
          url,
          recordedAt: new Date().toISOString(),
        },
      });

      console.log("Video stored:", url);
    };

    recorder.start();
    setTimeout(() => recorder.stop(), 3000);
  };

  // -----------------------------------------------------------
  // AUDIO RECORDING
  // -----------------------------------------------------------
  const startAudioRecording = (evDocId) => {
    if (!mediaStreamRef.current || !evDocId) return;

    audioChunksRef.current = [];

    const audioStream = new MediaStream(
      mediaStreamRef.current.getAudioTracks()
    );

    const recorder = new MediaRecorder(audioStream, {
      mimeType: "audio/webm",
    });

    const evDocRef = doc(firestore, "evidences", evDocId);

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });

      const fileName = `evidence_audio_${Date.now()}.webm`;
      const sRef = storageRef(storage, `evidence/${fileName}`);
      await uploadBytes(sRef, blob);
      const url = await getDownloadURL(sRef);

      await updateDoc(evDocRef, {
        audio: {
          url,
          recordedAt: new Date().toISOString(),
        },
      });

      console.log("Audio stored:", url);
    };

    audioRecorderRef.current = recorder;
    recorder.start();
  };

  // -----------------------------------------------------------
// EVIDENCE DOCUMENT CREATE + START CAPTURES
// -----------------------------------------------------------
const startEvidenceCollection = async (sessionId, lat, lng) => {
  const evCol = collection(firestore, "evidences");

  const evDoc = await addDoc(evCol, {
    sessionId,
    createdAt: new Date().toISOString(),
    startLocation: { lat, lng },
    images: [],
    video: null,
    audio: null,
  });

  const evDocId = evDoc.id;
  evidenceDocIdRef.current = evDocId;
  videoRecordedRef.current = false;

  startImageCaptureLoop(evDocId);
  startShortVideoRecording(evDocId);
  startAudioRecording(evDocId);
};

  // -----------------------------------------------------------
  // STOP EVERYTHING
  // -----------------------------------------------------------
  const stopLocationWatch = () => {
    if (locationWatchIdRef.current)
      navigator.geolocation.clearWatch(locationWatchIdRef.current);

    if (imageIntervalRef.current) clearInterval(imageIntervalRef.current);

    if (audioRecorderRef.current) {
      try {
        audioRecorderRef.current.stop();
      } catch {}
    }

    setIsTracking(false);
    setStatus({ message: "Stopped.", type: "" });

    setTimeout(
      () => setStatus({ message: "Say 'Help me' or press SOS.", type: "" }),
      2000
    );
  };

  // -----------------------------------------------------------
  // SEND ALERT (backend)
  // -----------------------------------------------------------
  
  const sendAlert = useCallback(
  async (lat, lng) => {
    try {
      const user = auth.currentUser;
      if (!user) {
        console.error("No logged-in user");
        setStatus({ message: "Please login again.", type: "error" });
        setIsLoading(false);
        return;
      }

      await captureImageToStorage();

      console.log("user uid",user.uid);
      console.log("latitued",lat);
      console.log("longitude",lng);

      await axios.post("http://localhost:5000/api/sos", {
        uid: user.uid,        // ✔ now guaranteed
        latitude: Number(lat),
        longitude: Number(lng),
      });

      setStatus({ message: "SOS Sent!", type: "success" });
    } catch (err) {
      console.error(err);
      setStatus({ message: "SOS failed.", type: "error" });
    } finally {
      setIsLoading(false);
      commandTriggeredRef.current = false;
    }
  },
  []
);

  // -----------------------------------------------------------
  // TRIGGER SOS
  // -----------------------------------------------------------
  const handleSOSClick = () => {
    if (isLoading) return;

    setIsLoading(true);
    setStatus({ message: "Locating…", type: "" });

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;

        const id = Date.now().toString();
        setSessionId(id);
        setIsTracking(true);

        await startEvidenceCollection(id, latitude, longitude);

        locationWatchIdRef.current = navigator.geolocation.watchPosition(
          (p) => {
            const { latitude, longitude } = p.coords;
            set(databaseRef(database, `sessions/${id}`), {
              lat: latitude,
              lng: longitude,
              timestamp: Date.now(),
            });
          },
          () => {},
          { enableHighAccuracy: true }
        );

        sendAlert(latitude, longitude);
      },
      () => {
        setStatus({ message: "Location unavailable.", type: "error" });
        setIsLoading(false);
      }
    );
  };

  // -----------------------------------------------------------
  // OPEN LIVE MAP
  // -----------------------------------------------------------
  const openMap = () => {
    if (!sessionId)
      return setStatus({ message: "Start SOS first.", type: "error" });

    navigate(`/track/${sessionId}`);
  };

  // ----------------------------------------------------------
  // periodic safty check
  // ----------------------------------------------------------
    const scheduleNextSafetyCheck = () => {
    if (!safetyEnabled || !safeWord) return;

    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
    }

    // 5 minutes
    safetyTimerRef.current = setTimeout(() => {
      openSafetyCheckModal();
    },5*1000);
  };

    const openSafetyCheckModal = () => {
    if (!safetyEnabled || !safeWord) return;

    modalOpenRef.current = true;
    setShowCheckModal(true);
    setCheckInput("");
    setCheckError("");

    // 10 min auto SOS
    if (autoSosTimerRef.current) {
      clearTimeout(autoSosTimerRef.current);
    }

    autoSosTimerRef.current = setTimeout(() => {
      if (modalOpenRef.current) {
        console.log("Auto SOS from safety check…");
        handleSOSClick();           // 🔥 same SOS
        setShowCheckModal(false);
        modalOpenRef.current = false;
      }
    }, 10*1000);
  };

    const handleSafetySubmit = () => {
    if (!checkInput.trim()) {
      setCheckError("Please enter your safe word.");
      return;
    }

    if (checkInput.trim() !== safeWord) {
      setCheckError("Incorrect safe word. Try again.");
      return;
    }

    // Correct ✅
    if (autoSosTimerRef.current) {
      clearTimeout(autoSosTimerRef.current);
      autoSosTimerRef.current = null;
    }

    setShowCheckModal(false);
    modalOpenRef.current = false;
    setCheckInput("");
    setCheckError("");

    // Schedule next 5-min check
    scheduleNextSafetyCheck();
  };

    const handleChangeSafeWord = async () => {
    setEditError("");

    // Pehle se word hai to OLD check
    if (safeWord) {
      if (editOld.trim() !== safeWord) {
        setEditError("Old safe word is incorrect.");
        return;
      }
    }

    if (!editNew.trim() || editNew.trim().length < 3) {
      setEditError("New safe word must be at least 3 characters.");
      return;
    }

    if (editNew.trim() !== editConfirm.trim()) {
      setEditError("New word & confirm do not match.");
      return;
    }

    const newWord = editNew.trim();

    const user = auth.currentUser;
    if (!user) {
      setEditError("Please login again.");
      return;
    }

    const uRef = databaseRef(database, "users/" + user.uid);

    try {
      await update(uRef, {
        safeWord: newWord,
        // if first time, automatically enable
        safetyEnabled: true,
      });

      setSafeWord(newWord);
      setSafetyEnabled(true);
      setShowEditModal(false);
      setEditOld("");
      setEditNew("");
      setEditConfirm("");
      // start cycle
      scheduleNextSafetyCheck();
    } catch (err) {
      console.error(err);
      setEditError("Failed to save safe word.");
    }
  };

    const handleSafetyToggle = async (e) => {
    const checked = e.target.checked;

    // Agar safeWord hi nahi hai → modal open, toggle revert
    if (!safeWord) {
      setShowEditModal(true);
      return;
    }

    setSafetyEnabled(checked);

    const user = auth.currentUser;
    if (user) {
      const uRef = databaseRef(database, "users/" + user.uid);
      await update(uRef, { safetyEnabled: checked });
    }

    if (checked) {
      scheduleNextSafetyCheck();
    } else {
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
      if (autoSosTimerRef.current) {
        clearTimeout(autoSosTimerRef.current);
        autoSosTimerRef.current = null;
      }
      modalOpenRef.current = false;
      setShowCheckModal(false);
    }
  };

  
  
  // Auto schedule check when toggle ON & safeWord present
  useEffect(() => {
    if (safetyEnabled && safeWord && !safetyTimerRef.current) {
      scheduleNextSafetyCheck();
    }
  }, [safetyEnabled, safeWord]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      if (autoSosTimerRef.current) clearTimeout(autoSosTimerRef.current);
    };
  }, []);


  // -----------------------------------------------------------
  // UI
  // -----------------------------------------------------------
  return (
  <div className="app-shell">
    <Header />

    <div className="app-container">

      {/* SOS CARD */}
      <section className="hero-card">
        <div className="hero-top-row">
          <div className="hero-text-group">
            <p className="hero-title">Instant SOS</p>
            <p className="hero-subtitle">
              Say “Help me” or press SOS to alert volunteers and record evidence.
            </p>
          </div>

          <div className="hero-sos-wrapper">
            {!isTracking ? (
              <button
                className="sos-button"
                disabled={isLoading}
                onClick={handleSOSClick}
              >
                SOS
              </button>
            ) : (
              <button className="stop-button" onClick={stopLocationWatch}>
                Stop
              </button>
            )}
          </div>
        </div>

        <p className={`status-message ${status.type}`}>{status.message}</p>
      </section>

      {/* FEATURE GRID */}
      <section>
        <div className="feature-grid">
          <div className="feature-card" onClick={openMap}>
            <div className="feature-card-header">
              <div>
                <div className="feature-title">Live Map</div>
                <div className="feature-subtitle">Track your path</div>
              </div>
              <div className="feature-icon-badge">📍</div>
            </div>
            <span className="feature-pill">Location</span>
          </div>

          <div className="feature-card" onClick={triggerFakeCall}>
            <div className="feature-card-header">
              <div>
                <div className="feature-title">Fake Call</div>
                <div className="feature-subtitle">Escape danger</div>
              </div>
              <div className="feature-icon-badge">📞</div>
            </div>
            <span className="feature-pill">Safety</span>
          </div>

          <div className="feature-card" onClick={() => navigate("/ai")}>
            <div className="feature-card-header">
              <div>
                <div className="feature-title">AI Help</div>
                <div className="feature-subtitle">Ask questions</div>
              </div>
              <div className="feature-icon-badge">🤖</div>
            </div>
            <span className="feature-pill">OpenAI</span>
          </div>

          <div className="feature-card" onClick={() => navigate("/safe-places")}>
            <div className="feature-card-header">
              <div>
                <div className="feature-title">Safe Places</div>
                <div className="feature-subtitle">safety score</div>
              </div>
              <div className="feature-icon-badge">🛟</div>
            </div>
            <span className="feature-pill">ML Model</span>
          </div>
        </div>
      </section>
      
            {/* Periodic Safety Check */}
      <section className="safety-section">
        <div className="safety-row">
          <div>
            <p className="section-title-small">Periodic Safety Check</p>
            <p className="safety-caption">
              {safeWord
                ? "Every 5 minutes the app will ask your safe word. No reply in 10 min → SOS."
                : "Set a safe word to let the app auto-trigger SOS if you can't."}
            </p>
          </div>

          <label className="switch">
            <input
              type="checkbox"
              checked={safetyEnabled}
              onChange={handleSafetyToggle}
              disabled={!safeWord}
            />
            <span className="slider"></span>
          </label>
        </div>

        <button
          className="safeword-edit-btn"
          onClick={() => setShowEditModal(true)}
        >
          {safeWord ? "Edit Safe Word" : "Set Safe Word"}
        </button>

        {!safeWord && (
          <p className="auth-status error" style={{ marginTop: 4 , color:"#f32a60",}}>
            Set a safe word to enable periodic safety checks.
          </p>
        )}
      </section>


      {/* Quick Contacts */}
      <section>
        <p className="section-title">Quick Contacts</p>

        <div className="contacts-row">
          <button className="contact-chip" onClick={() => (window.location.href = "tel:112")}>
            <span>Police</span> <span>🚓</span>
          </button>

          <button className="contact-chip" onClick={() => (window.location.href = "tel:108")}>
            <span>Ambulance</span> <span>🚑</span>
          </button>

          <button className="contact-chip" onClick={() => (window.location.href = "tel:101")}>
            <span>Fire</span> <span>🚒</span>
          </button>
        </div>
      </section>

    </div>

    {/* Bottom nav */}
    <nav className="bottom-nav">
  <div
    className="bottom-nav-item active"
    onClick={() => navigate("/app")}
  >
    <span>🏠</span>
    <small>Home</small>
  </div>

  <div className="bottom-nav-item" onClick={openMap}>
    <span>📍</span>
    <small>Map</small>
  </div>

  <div
    className="bottom-nav-item"
    onClick={() => navigate("/profile")}
  >
    <span>👤</span>
    <small>Profile</small>
  </div>

  <div
    className="bottom-nav-item"
    onClick={() => navigate("/settings")}
  >
    <span>⚙️</span>
    <small>Settings</small>
  </div>
</nav>

    {/* Hidden camera */}
    <video ref={videoRef} autoPlay muted playsInline style={{
      position: "absolute",
      opacity: 0,
      width: 1,
      height: 1,
      pointerEvents: "none",
    }} />

    <canvas ref={canvasRef} style={{ display: "none" }} />

    {showFakeCall && <FakeCall onEndCall={handleEndCall} />}

       {showCheckModal && (
      <div className="safe-modal-backdrop">
        <div className="safe-modal">
          <h3>Are you safe?</h3>
          <p>
            Type your safe word. If you don’t respond within 10 minutes,
            SOS will be triggered automatically.
          </p>

          <input
            className="safe-modal-input"
            type="text"
            placeholder="Enter your safe word"
            value={checkInput}
            onChange={(e) => setCheckInput(e.target.value)}
          />

          {checkError && (
            <p className="auth-status error" style={{ marginTop: 4 }}>
              {checkError}
            </p>
          )}

          <div className="safe-modal-actions">
            <button
              className="safe-modal-btn secondary"
              onClick={() => {
                // user can't silently close - treat as not safe
                setCheckError("Please enter your safe word to confirm.");
              }}
            >
              Cancel
            </button>
            <button
              className="safe-modal-btn primary"
              onClick={handleSafetySubmit}
            >
              I’m Safe
            </button>
          </div>
        </div>
      </div>
    )}
   
       {showEditModal && (
      <div className="safe-modal-backdrop">
        <div className="safe-modal">
          <h3>{safeWord ? "Edit Safe Word" : "Set Safe Word"}</h3>
          <p>
            Choose a secret word that only you know. You’ll type this word
            to confirm you are safe.
          </p>

          {safeWord && (
            <input
              className="safe-modal-input"
              type="text"
              placeholder="Old Safe Word"
              value={editOld}
              onChange={(e) => setEditOld(e.target.value)}
            />
          )}

          <input
            className="safe-modal-input"
            type="text"
            placeholder="New Safe Word"
            value={editNew}
            onChange={(e) => setEditNew(e.target.value)}
          />

          <input
            className="safe-modal-input"
            type="text"
            placeholder="Confirm New Safe Word"
            value={editConfirm}
            onChange={(e) => setEditConfirm(e.target.value)}
          />

          {editError && (
            <p className="auth-status error" style={{ marginTop: 4 }}>
              {editError}
            </p>
          )}

          <div className="safe-modal-actions">
            <button
              className="safe-modal-btn secondary"
              onClick={() => {
                setShowEditModal(false);
                setEditOld("");
                setEditNew("");
                setEditConfirm("");
                setEditError("");
              }}
            >
              Close
            </button>
            <button
              className="safe-modal-btn primary"
              onClick={handleChangeSafeWord}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    )}


  </div>
);
}

export default App;
