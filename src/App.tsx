import { useEffect, useState } from "react";
import "./App.css";
import { io } from "socket.io-client";
type ChatMessage = {
  sender: string;
  message: { input: string };
  timeStamp: string;
  file?: string; // base64-data
  fileName?: string; // filnamn
};
const socket = io("wss://api.leetcode.se", {
  path: "/fos25",
});

function App() {
  const [chatRoom, setChatRoom] = useState("");
  const [userName, setUserName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const connectionStatus = connected ? "Connected" : "Disconnected";

  useEffect(() => {
    if (!submitted) return;

    // När en anslutning har upprättats
    socket.on("connect", () => {
      setConnected(true);
    });
    // När anslutningen har avslutats
    socket.on("disconnect", () => {
      setConnected(false);
    });
    // Ta emot meddelanden
    socket.on(chatRoom, (data: string) => {
      try {
        const receivedMessage: ChatMessage = JSON.parse(data);
        setMessages((prev) => [...prev, receivedMessage]);
      } catch (error) {
        console.error("Error parsing message:", error);
      }
    });
    // Rensa event listeners när komponenten avmonteras
    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off(chatRoom);
    };
  }, [submitted, chatRoom]);
  const emitEvent = () => {
    if (!input.trim()) return;
    const message: ChatMessage = {
      sender: userName,
      message: { input },
      timeStamp: new Date().toLocaleString("sv-SE", {
        dateStyle: "short",
        timeStyle: "short",
      }),
    };
    socket.emit(chatRoom, JSON.stringify(message));
    setMessages((prev) => [...prev, message]);
    // :tada: Konfetti
    if (input.toLowerCase().includes("grattis")) {
      import("canvas-confetti").then((confetti) => {
        confetti.default({
          particleCount: 120,
          spread: 70,
          startVelocity: 45,
          gravity: 0.8,
          ticks: 200,
          colors: ["#f545b2ff", "#FF4081", "#ff00e6ff", "#ff00ccff"],
          origin: { y: 0.6 },
        });
      });
    }
    setInput("");
  };

  if (!submitted) {
    return (
      <div className="setup-container">
        <h2>Välj chatrum och användarnamn</h2>
        <input
          type="text"
          placeholder="Chatrum..."
          value={chatRoom}
          onChange={(e) => setChatRoom(e.target.value)}
        />
        <input
          type="text"
          placeholder="Användarnamn..."
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
        />
        <button
          onClick={() => {
            if (chatRoom && userName) setSubmitted(true);
          }}
        >
          Starta chatt
        </button>
      </div>
    );
  }

  return (
    <>
      <div id="messages-container">
        <div id="chat-messages">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`chat-message ${
                message.sender === userName ? "sent" : "received"
              }`}
            >
              <strong>{message.sender}</strong>
              <div>{message.message.input}</div>
            </div>
          ))}
        </div>
        <div className="input-container">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && emitEvent()}
            placeholder="Skriv ett meddelande..."
          />
          <button id="sendButton" onClick={emitEvent}>
            Skicka
          </button>
        </div>
      </div>
    </>
  );
}
export default App;
