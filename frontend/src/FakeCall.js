import React, { useEffect, useRef, useState } from "react";
import ringtoneAudio from "./assets/ringtone.mp3";
import conversationAudio from "./assets/conversation.mp3";
import "./App.css";

function FakeCall({ onEndCall }) {
  const [callStatus, setCallStatus] = useState("incoming"); // incoming | connected
  const [timer, setTimer] = useState(0);

  const ringtoneRef = useRef(null);
  const conversationRef = useRef(null);

  // Format call timer
  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m < 10 ? "0" : ""}${m}:${sec < 10 ? "0" : ""}${sec}`;
  };

  // -------------------------------------------------------
  // SETUP AUDIO WHEN SCREEN OPENS
  // -------------------------------------------------------
  useEffect(() => {
    // Prepare ringtone
    ringtoneRef.current = new Audio(ringtoneAudio);
    ringtoneRef.current.loop = true;
    ringtoneRef.current.muted = false;
    ringtoneRef.current.playsInline = true;

    // Prepare conversation audio
    conversationRef.current = new Audio(conversationAudio);
    conversationRef.current.muted = false;
    conversationRef.current.playsInline = true;

    // 🔥 Try autoplay (will work because we unlocked audio earlier)
    ringtoneRef.current.play().catch((err) => {
      console.log("Ringtone autoplay blocked:", err);
    });

    return () => {
      if (ringtoneRef.current) {
        ringtoneRef.current.pause();
        ringtoneRef.current.currentTime = 0;
      }
      if (conversationRef.current) {
        conversationRef.current.pause();
        conversationRef.current.currentTime = 0;
      }
    };
  }, []);

  // -------------------------------------------------------
  // CALL TIMER WHEN CONNECTED
  // -------------------------------------------------------
  useEffect(() => {
    let int;
    if (callStatus === "connected") {
      int = setInterval(() => setTimer((t) => t + 1), 1000);
    }
    return () => clearInterval(int);
  }, [callStatus]);

  // -------------------------------------------------------
  // ACCEPT CALL
  // -------------------------------------------------------
  const acceptCall = () => {
    ringtoneRef.current.pause();
    ringtoneRef.current.currentTime = 0;

    // User click → browser guaranteed to allow audio
    conversationRef.current.play().catch((err) => {
      console.log("Conversation play blocked:", err);
    });

    setCallStatus("connected");
  };

  // -------------------------------------------------------
  // END CALL
  // -------------------------------------------------------
  const endCall = () => {
    ringtoneRef.current?.pause();
    conversationRef.current?.pause();
    onEndCall();
  };

  return (
    <div className="fakecall-overlay fadeIn">
      <div className="fakecall-screen slideUp">

        {/* Caller Info */}
        <div className="fakecall-top">
          <div className="fakecall-avatar-large">👩‍🦰</div>

          <h2 className="fakecall-name-large">Mom</h2>

          <p className="fakecall-status-text">
            {callStatus === "incoming" ? "Incoming call…" : formatTime(timer)}
          </p>
        </div>

        {/* Call Buttons */}
        <div className="fakecall-actions">

          {callStatus === "incoming" ? (
            <>
              {/* Decline */}
              <div className="fakecall-btn-group">
                <button className="fakecall-btn decline" onClick={endCall}>
                  ❌
                </button>
                <span>Decline</span>
              </div>

              {/* Accept */}
              <div className="fakecall-btn-group">
                <button className="fakecall-btn accept" onClick={acceptCall}>
                  📞
                </button>
                <span>Answer</span>
              </div>
            </>
          ) : (
            <>
              {/* End Call */}
              <div className="fakecall-btn-group">
                <button className="fakecall-btn decline" onClick={endCall}>
                  🔴
                </button>
                <span>End Call</span>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

export default FakeCall;
