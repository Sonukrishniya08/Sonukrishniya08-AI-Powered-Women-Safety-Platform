import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function AiChat() {
  const navigate = useNavigate();

  const [messages, setMessages] = useState([
    { from: "ai", text: "Hi, I'm your safety assistant. How can I help?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input.trim();
    setMessages((prev) => [...prev, { from: "user", text: userMessage }]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.REACT_APP_OPENROUTER_API_KEY}`,
            Referer: window.location.origin,
            "X-Title": "SafeHer AI Chat",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  "You are a women's safety expert. Reply calmly, clearly, and with practical help.",
              },
              ...messages.map((m) => ({
                role: m.from === "user" ? "user" : "assistant",
                content: m.text,
              })),
              { role: "user", content: userMessage },
            ],
          }),
        }
      );

      const data = await response.json();
      console.log("OpenRouter Response:", data);

      if (data.error) {
        setMessages((prev) => [
          ...prev,
          { from: "ai", text: "AI Error: " + data.error.message },
        ]);
        setLoading(false);
        return;
      }

      const reply =
        data?.choices?.[0]?.message?.content ||
        "Sorry, I couldn't understand that.";

      setMessages((prev) => [...prev, { from: "ai", text: reply }]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [
        ...prev,
        { from: "ai", text: "Network error. Please try again." },
      ]);
    }

    setLoading(false);
  };

  return (
    <div className="chat-shell-pink">
      <div className="chat-header-pink">
        <button className="back-btn" onClick={() => navigate("/app")}>
          ←
        </button>
        <h3 className="chat-title-pink">AI Safety Chat</h3>
      </div>

      <div className="chat-messages-pink">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`chat-bubble ${
              m.from === "user" ? "user" : "ai"
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && <div className="chat-bubble ai">Typing…</div>}
      </div>

      <form className="chat-input-bar-pink" onSubmit={sendMessage}>
        <input
          className="chat-input-pink"
          placeholder="Ask about safety, danger, steps..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button className="chat-send-btn-pink" disabled={loading}>
          ➤
        </button>
      </form>
    </div>
  );
}

export default AiChat;




// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";

// function AiChat() {
//   const navigate = useNavigate();

//   const [messages, setMessages] = useState([
//     { from: "ai", text: "Hi, I'm your safety assistant. How can I help?" },
//   ]);
//   const [input, setInput] = useState("");
//   const [loading, setLoading] = useState(false);

//   const sendMessage = async (e) => {
//     e.preventDefault();
//     if (!input.trim()) return;

//     const userMessage = input.trim();
//     setMessages((prev) => [...prev, { from: "user", text: userMessage }]);
//     setInput("");
//     setLoading(true);

//     try {
//       const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",

//           // ✅ The ONLY correct headers for browser
//           Authorization: `Bearer ${process.env.REACT_APP_OPENROUTER_API_KEY}`,
//           Referer: window.location.origin,   // <-- correct spelling
//           "X-Title": "SafeHer AI Chat",
//         },
//         body: JSON.stringify({
//           model: "gpt-4o-mini",
//           messages: [
//             {
//               role: "system",
//               content:
//                 "You are a women's safety expert. Reply calmly, clearly,short, and with practical help.",
//             },
//             ...messages.map((m) => ({
//               role: m.from === "user" ? "user" : "assistant",
//               content: m.text,
//             })),
//             { role: "user", content: userMessage },
//           ],
//         }),
//       });

//       const data = await response.json();
//       console.log("OpenRouter Response:", data);

//       // Error from OpenRouter
//       if (data.error) {
//         setMessages((prev) => [
//           ...prev,
//           { from: "ai", text: "AI Error: " + data.error.message },
//         ]);
//         setLoading(false);
//         return;
//       }

//       const reply =
//         data?.choices?.[0]?.message?.content ||
//         "Sorry, I couldn't understand that.";

//       setMessages((prev) => [...prev, { from: "ai", text: reply }]);
//     } catch (err) {
//       console.error("Chat error:", err);
//       setMessages((prev) => [
//         ...prev,
//         { from: "ai", text: "Network error. Please try again." },
//       ]);
//     }

//     setLoading(false);
//   };

//   return (
//     <div className="chat-shell">
//       <div className="chat-header">
//         <button className="back-btn" onClick={() => navigate("/app")}>
//           ←
//         </button>
//         <h3 className="chat-title">AI Safety Chat</h3>
//       </div>

//       <div className="chat-messages">
//         {messages.map((m, i) => (
//           <div key={i} className={`chat-bubble ${m.from === "user" ? "user" : "ai"}`}>
//             {m.text}
//           </div>
//         ))}

//         {loading && <div className="chat-bubble ai">Typing…</div>}
//       </div>

//       <form className="chat-input-bar" onSubmit={sendMessage}>
//         <input
//           className="chat-input"
//           placeholder="Ask safety questions..."
//           value={input}
//           onChange={(e) => setInput(e.target.value)}
//           disabled={loading}
//         />
//         <button className="chat-send-btn" disabled={loading}>
//           ➤
//         </button>
//       </form>
//     </div>
//   );
// }

// export default AiChat;
