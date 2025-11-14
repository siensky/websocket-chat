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
  // === Setup-steg ===
  const [chatRoom, setChatRoom] = useState(
    localStorage.getItem("chatRoom") || ""
  );
  const [userName, setUserName] = useState(
    localStorage.getItem("userName") || ""
  );
  const [submitted, setSubmitted] = useState(
    () =>
      !!(localStorage.getItem("userName") && localStorage.getItem("chatRoom"))
  );
  // === Chat-state ===
  // connection status is available from socket but not displayed currently
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem("messages");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  // connectionStatus could be used for UI; keep state only for now
  // === LocalStorage för användare, rum och meddelanden ===
  useEffect(() => {
    localStorage.setItem("userName", userName);
    localStorage.setItem("chatRoom", chatRoom);
  }, [userName, chatRoom]);
  useEffect(() => {
    localStorage.setItem("messages", JSON.stringify(messages));
  }, [messages]);
  // === Socket-hantering ===
  useEffect(() => {
    if (!submitted) return;
    // (Optional) socket connect/disconnect handlers could be added here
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
  // === Filuppladdning ===
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      const fileData = reader.result as string;
      const fileName = selectedFile.name;
      const message: ChatMessage = {
        sender: userName,
        message: { input: `:paperclip: Bifogad fil: ${fileName}` },
        timeStamp: new Date().toLocaleString("sv-SE", {
          dateStyle: "short",
          timeStyle: "short",
        }),
        file: fileData,
        fileName,
      };
      socket.emit(chatRoom, JSON.stringify(message));
      setMessages((prev) => [...prev, message]);
    };
    reader.readAsDataURL(selectedFile);
  };
  // === Skicka textmeddelande ===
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
  // === Setup-sida före chatten ===
  if (!submitted) {
    return (
      <div className="setup-container">
        <h2 id="choose-text">Välj chatrum och användarnamn</h2>
        <div className="setup-input-container">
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
            id="sendButton"
            onClick={() => {
              if (chatRoom && userName) {
                setSubmitted(true);
              }
            }}
          >
            Starta chatt
          </button>
        </div>
      </div>
    );
  }
  // === Själva chatten ===
  return (
    <div className="app-container">
      {/* Serverlistan till vänster */}
      <div className="server-list">
        {["A", "B", "+"].map((server) => (
          <div
            key={server}
            className={`server-icon ${chatRoom === server ? "active" : ""}`}
            onClick={() => {
              if (server === "+") {
                const newRoom = prompt("Ange ett annat chattrum:");
                if (newRoom) {
                  setMessages([]); // rensar texten när man byter chatten
                  setChatRoom(newRoom);
                }
              } else {
                if (chatRoom !== server) {
                  setMessages([]);
                  setChatRoom(server);
                }
              }
            }}
          >
            {server}
          </div>
        ))}
      </div>
      <div id="messages-container">
        {/* Gruppnamn överst */}
        <div className="group-header">
          <input
            type="text"
            value={chatRoom}
            onChange={(e) => setChatRoom(e.target.value)}
            placeholder="Skriv gruppnamn..."
          />
        </div>
        {/* Meddelandelista */}
        <div id="chat-messages">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`chat-message ${
                message.sender === userName ? "sent" : "received"
              }`}
            >
              <div className="message-header">
                <strong>{message.sender}</strong>
                <span className="timestamp">{message.timeStamp}</span>
              </div>
              <div>{message.message.input}</div>
              {message.file && (
                <a
                  href={message.file}
                  download={message.fileName}
                  className="file-link"
                >
                  :arrow_down: Ladda ner {message.fileName}
                </a>
              )}
            </div>
          ))}
        </div>
        {/* Inputfält + knappar */}
        <div className="input-container">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && emitEvent()}
            placeholder="Skriv ett meddelande..."
          />
          <input
            type="file"
            id="fileInput"
            style={{ display: "none" }}
            onChange={handleFileUpload}
          />
          <button
            id="fileLogo"
            onClick={() => document.getElementById("fileInput")?.click()}
          >
            :paperclip:
          </button>
          <button id="sendButton" onClick={emitEvent}>
            Skicka
          </button>
        </div>
      </div>
    </div>
  );
}
export default App;
