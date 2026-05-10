/**
 * Purpose:
 * We keep chat rendering and input handling in its own component so our page can
 * treat chat as just another slice of live game state. This keeps message UI,
 * timestamps, and send controls out of the socket orchestration code.
 */

import { formatShortTime } from "./formatters";
import type { ChatMessage } from "./types";

// ---- PROPS ----
// The page owns the draft text and send handler; this component just renders them.
interface ChatPanelProps {
  chat: ChatMessage[];
  draft: string;
  localUsername: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
}

export function ChatPanel({
  chat,
  draft,
  localUsername,
  onDraftChange,
  onSend,
}: ChatPanelProps) {
  return (
    <div className="panel">
      <div className="panel-hd">Live Chat</div>
      <div className="chat-window">
        <div className="chat-messages">
          {chat.map((message) => {
            // System messages get a different style so room events stand out from player chat.
            const isSystem = message.kind === "system";
            const isMine = message.sender === localUsername;
            return (
              <div
                key={message.id}
                className={`chat-msg ${isSystem ? "sys" : ""} ${isMine ? "mine" : ""}`.trim()}
              >
                {!isSystem && (
                  <div className="msg-meta">
                    <span className="msg-sender">{isMine ? "We" : message.sender}</span>
                    <span className="msg-time">{formatShortTime(message.timestamp)}</span>
                  </div>
                )}
                <div className="msg-bubble">{message.text}</div>
              </div>
            );
          })}
        </div>
        <div className="chat-input-row">
          <input
            type="text"
            placeholder="Type a message..."
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onSend();
              }
            }}
          />
          <button onClick={onSend}>Send</button>
        </div>
      </div>
    </div>
  );
}
