import React, { useState, useEffect, useRef } from 'react';
// Import your audio assets
import ringtoneAudio from './assets/ringtone.mp3';
import conversationAudio from './assets/conversation.mp3';

function FakeCall({ onEndCall }) {
  const [callStatus, setCallStatus] = useState('incoming'); // 'incoming' or 'connected'
  const [timer, setTimer] = useState(0);

  // Refs to hold the Audio objects
  const ringtoneRef = useRef(null);
  const conversationRef = useRef(null);

  useEffect(() => {
    // Initialize audio objects
    // Note: In a real browser environment, these will load your actual mp3s
    ringtoneRef.current = new Audio(ringtoneAudio);
    conversationRef.current = new Audio(conversationAudio);

    // Configure ringtone to loop
    ringtoneRef.current.loop = true;

    // Try to play the ringtone immediately
    const playRingtone = async () => {
      try {
        await ringtoneRef.current.play();
      } catch (error) {
        console.error("Autoplay blocked:", error);
      }
    };

    playRingtone();

    // Cleanup function: Stop all sounds when the component unmounts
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

  // Timer for connected call
  useEffect(() => {
    let interval;
    if (callStatus === 'connected') {
      interval = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  // Format timer (MM:SS)
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleAccept = () => {
    // Stop ringtone
    if (ringtoneRef.current) {
      ringtoneRef.current.pause();
      ringtoneRef.current.currentTime = 0;
    }
    
    // Start conversation
    if (conversationRef.current) {
      conversationRef.current.play().catch(e => console.log("Error playing conversation:", e));
    }

    setCallStatus('connected');
  };

  const handleDecline = () => {
    // Audio cleanup is handled by useEffect, but we pause here for immediate response
    if (ringtoneRef.current) ringtoneRef.current.pause();
    if (conversationRef.current) conversationRef.current.pause();
    
    onEndCall();
  };

  return (
    <div className="fakecall-container" style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'linear-gradient(180deg, #2a2a2a 0%, #121212 100%)', zIndex: 100,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '50px 20px', boxSizing: 'border-box'
    }}>
      
      {/* Caller Info Section */}
      <div className="fakecall-caller-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div className="fakecall-avatar" style={{
          width: '120px', height: '120px', borderRadius: '50%', backgroundColor: '#555',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem', fontWeight: 'bold', color: '#E0E0E0', marginBottom: '1.5rem'
        }}>M</div>
        <h1 className="fakecall-name" style={{ fontSize: '2.5rem', fontWeight: '600', color: '#E0E0E0', marginBottom: '0.5rem' }}>Mom</h1>
        
        <div className="fakecall-status" style={{ fontSize: '1.2rem', color: '#aaa' }}>
          {callStatus === 'incoming' ? 'Incoming call...' : formatTime(timer)}
        </div>
      </div>

      {/* Action Buttons Section */}
      <div className="fakecall-actions" style={{ display: 'flex', justifyContent: 'space-around', width: '100%', maxWidth: '350px' }}>
        
        {callStatus === 'incoming' && (
          <>
            <button className="fakecall-button" onClick={handleDecline} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', border: 'none', background: 'none', color: '#E0E0E0', cursor: 'pointer', fontSize: '1rem' }}>
              <div className="icon fakecall-decline" style={{ width: '70px', height: '70px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem', fontSize: '2rem', backgroundColor: '#dc3545' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="white"><path d="M12 9c-1.6 0-3.15.25-4.6.72l-1.2-1.6c2.05-.73 4.26-1.12 6.5-1.12 2.24 0 4.45.39 6.5 1.12l-1.2 1.6C15.85 9.25 13.6 9 12 9zm0-3.5c-2.73 0-5.22.55-7.5 1.55L3.2 5.2C5.79 3.86 8.8 3 12 3c3.2 0 6.21.86 8.8 2.2l-1.3 1.85C16.52 6.05 14.73 5.5 12 5.5zM.7 9.4l3.2 4.3c.73 1 2.19 1.02 2.95.06l2.2-2.81c.41-.52.63-1.17.63-1.84V7.5c1.55-.45 3.15-.45 4.7 0v1.61c0 .67.22 1.32.63 1.84l2.2 2.81c.76.96 2.22.94 2.95-.06l3.2-4.3c.82-1.1.74-2.65-.19-3.65C20.49 2.94 16.44 1 12 1 7.56 1 3.51 2.94.72 5.75-.21 6.75-.29 8.3.7 9.4z"/></svg>
              </div>
              Decline
            </button>

            <button className="fakecall-button" onClick={handleAccept} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', border: 'none', background: 'none', color: '#E0E0E0', cursor: 'pointer', fontSize: '1rem' }}>
              <div className="icon fakecall-accept" style={{ width: '70px', height: '70px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem', fontSize: '2rem', backgroundColor: '#28a745', animation: 'pulse 1.5s infinite' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="white"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-2.2 2.2a15.057 15.057 0 0 1-6.59-6.59l2.2-2.21a.96.96 0 0 0 .25-1.01A11.36 11.36 0 0 1 8.5 4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1 0 9.39 7.61 17 17 17 .55 0 1-.45 1-1v-3.5c0-.55-.45-1-1-1zM12 14c.22-.33.33-.5.33-.5.31-.48.56-1.03.71-1.61.3-.58.59-1.19.82-1.84.21-.62.35-1.28.4-1.96.04-.68.02-1.37-.08-2.05-.1-.68-.3-1.34-.57-1.96-.29-.61-.65-1.18-1.08-1.69-.42-.51-.92-.96-1.48-1.32-.55-.36-1.16-.64-1.8-.82-.64-.18-1.31-.27-2.01-.27-.69 0-1.36.09-2.01.27-.64.18-1.25.46-1.8.82-.56.36-1.06.81-1.48 1.32-.43.51-.79 1.08-1.08 1.69-.27.62-.47 1.28-.57 1.96-.11.68-.13 1.37-.08 2.05.05.68.19 1.34.4 1.96.23.65.52 1.26.82 1.84.15.58.4 1.13.71 1.61 0 0 .11.17.33.5z"/></svg>
              </div>
              Accept
            </button>
          </>
        )}

        {callStatus === 'connected' && (
          <button className="fakecall-button" onClick={handleDecline} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', border: 'none', background: 'none', color: '#E0E0E0', cursor: 'pointer', fontSize: '1rem' }}>
            <div className="icon fakecall-decline" style={{ width: '70px', height: '70px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem', fontSize: '2rem', backgroundColor: '#dc3545' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="white"><path d="M12 9c-1.6 0-3.15.25-4.6.72l-1.2-1.6c2.05-.73 4.26-1.12 6.5-1.12 2.24 0 4.45.39 6.5 1.12l-1.2 1.6C15.85 9.25 13.6 9 12 9zm0-3.5c-2.73 0-5.22.55-7.5 1.55L3.2 5.2C5.79 3.86 8.8 3 12 3c3.2 0 6.21.86 8.8 2.2l-1.3 1.85C16.52 6.05 14.73 5.5 12 5.5zM.7 9.4l3.2 4.3c.73 1 2.19 1.02 2.95.06l2.2-2.81c.41-.52.63-1.17.63-1.84V7.5c1.55-.45 3.15-.45 4.7 0v1.61c0 .67.22 1.32.63 1.84l2.2 2.81c.76.96 2.22.94 2.95-.06l3.2-4.3c.82-1.1.74-2.65-.19-3.65C20.49 2.94 16.44 1 12 1 7.56 1 3.51 2.94.72 5.75-.21 6.75-.29 8.3.7 9.4z"/></svg>
            </div>
            End Call
          </button>
        )}

      </div>
    </div>
  );
}

export default FakeCall;