import { useEffect, useState } from "react";
import "./App.css";
import { io } from "socket.io-client";
type ChatMessage = {
  sender: string;
  message: { input: string };
};
// Skapa socket-anslutning vid start av appen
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
    if (!input.trim()) return; // Skicka inte tomma meddelanden
    const message: ChatMessage = {
      sender: userName,
      message: { input },
    };
    socket.emit(chatRoom, JSON.stringify(message));
    setMessages((prev) => [...prev, message]);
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
