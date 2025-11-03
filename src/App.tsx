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
const chat_room = prompt("Välj chatrumm");
const name = prompt("Välj användarnamn");
function App() {
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const connectionStatus = connected ? "Connected" : "Disconnected";
  useEffect(() => {
    // När en anslutning har upprättats
    socket.on("connect", () => {
      setConnected(true);
    });
    // När anslutningen har avslutats
    socket.on("disconnect", () => {
      setConnected(false);
    });
    // Ta emot meddelanden
    socket.on(chat_room, (data: string) => {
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
      socket.off(chat_room);
    };
  }, []);
  const emitEvent = () => {
    if (!input.trim()) return; // Skicka inte tomma meddelanden
    const message: ChatMessage = {
      sender: name,
      message: { input },
    };
    socket.emit(chat_room, JSON.stringify(message));
    setMessages((prev) => [...prev, message]);
    setInput("");
  };
  return (
    <div id="messages-container">
      <div id="chat-messages">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`chat-message ${
              message.sender === name ? "sent" : "received"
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
  );
}
export default App;
