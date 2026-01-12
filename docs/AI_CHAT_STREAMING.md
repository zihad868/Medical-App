# AI Chat Streaming Implementation

## Overview
The AI chat now supports **real-time streaming responses** from OpenAI. Instead of waiting for the complete response, the AI answer will be streamed chunk-by-chunk to provide a better user experience similar to ChatGPT.

## How It Works

### Backend Flow:
1. **User sends message** via WebSocket with type `sendMessage`
2. **Stream Start** - Server sends a `streamStart` event to notify the client
3. **Streaming** - OpenAI streams the response, each chunk is immediately sent to the client via `streamChunk` events
4. **Stream End** - Server sends a `streamEnd` event with the complete message info
5. **Database** - The complete answer is saved to the database

### WebSocket Events

#### 1. Client → Server: Send a Question
```json
{
  "type": "sendMessage",
  "question": "What are the symptoms of flu?"
}
```

#### 2. Server → Client: Stream Start
```json
{
  "type": "streamStart",
  "question": "What are the symptoms of flu?",
  "timestamp": "2026-01-12T12:53:05.000Z"
}
```

#### 3. Server → Client: Stream Chunks (multiple)
```json
{
  "type": "streamChunk",
  "chunk": "The common symptoms ",
  "timestamp": "2026-01-12T12:53:05.123Z"
}
```
```json
{
  "type": "streamChunk",
  "chunk": "of flu include fever, ",
  "timestamp": "2026-01-12T12:53:05.234Z"
}
```
```json
{
  "type": "streamChunk",
  "chunk": "cough, and fatigue...",
  "timestamp": "2026-01-12T12:53:05.345Z"
}
```

#### 4. Server → Client: Stream End
```json
{
  "type": "streamEnd",
  "messageId": "chat-message-id-123",
  "timestamp": "2026-01-12T12:53:06.000Z",
  "error": null
}
```

If there's an error:
```json
{
  "type": "streamEnd",
  "messageId": null,
  "timestamp": "2026-01-12T12:53:06.000Z",
  "error": "Sorry, an error occurred while processing your request."
}
```

## Client-Side Implementation Examples

### JavaScript/TypeScript Example

```typescript
let currentAnswer = "";
let isStreaming = false;

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  switch (data.type) {
    case "streamStart":
      // Reset for new message
      currentAnswer = "";
      isStreaming = true;
      console.log("Stream started for:", data.question);
      // Show loading indicator or typing animation
      showTypingIndicator();
      break;

    case "streamChunk":
      // Append the chunk to the current answer
      currentAnswer += data.chunk;
      // Update UI with the growing answer
      updateChatUI(currentAnswer);
      break;

    case "streamEnd":
      isStreaming = false;
      hideTypingIndicator();
      
      if (data.error) {
        console.error("Stream error:", data.error);
        showError(data.error);
      } else {
        console.log("Stream completed, messageId:", data.messageId);
        // Mark message as complete in UI
        markMessageComplete(data.messageId);
      }
      break;

    case "messageResponse":
      // This is the old non-streaming format (backwards compatible)
      displayMessage(data.question, data.answer);
      break;
  }
};

// Send a message
function sendMessage(question) {
  ws.send(JSON.stringify({
    type: "sendMessage",
    question: question
  }));
}
```

### React Example

```tsx
import React, { useState, useEffect, useRef } from 'react';

function AIChat() {
  const [messages, setMessages] = useState([]);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    // WebSocket setup
    const ws = new WebSocket('wss://your-backend.com/ws/?token=your-token');
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      switch (data.type) {
        case "streamStart":
          setStreamingMessage("");
          setIsStreaming(true);
          break;

        case "streamChunk":
          setStreamingMessage(prev => prev + data.chunk);
          break;

        case "streamEnd":
          setIsStreaming(false);
          if (!data.error) {
            // Add the complete message to messages list
            setMessages(prev => [...prev, {
              id: data.messageId,
              text: streamingMessage,
              timestamp: data.timestamp
            }]);
          }
          setStreamingMessage("");
          break;
      }
    };

    return () => ws.close();
  }, []);

  const sendMessage = (question) => {
    wsRef.current.send(JSON.stringify({
      type: "sendMessage",
      question
    }));
  };

  return (
    <div className="chat-container">
      {/* Previous messages */}
      {messages.map(msg => (
        <div key={msg.id} className="message">
          {msg.text}
        </div>
      ))}
      
      {/* Streaming message */}
      {isStreaming && (
        <div className="message streaming">
          {streamingMessage}
          <span className="cursor">▋</span>
        </div>
      )}
    </div>
  );
}
```

### Vanilla JavaScript Example (Simple)

```javascript
const ws = new WebSocket('wss://your-backend.com/ws/?token=your-token');
const chatContainer = document.getElementById('chat-container');
let streamingDiv = null;

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.type === 'streamStart') {
    // Create a new div for the streaming message
    streamingDiv = document.createElement('div');
    streamingDiv.className = 'message ai streaming';
    chatContainer.appendChild(streamingDiv);
  }
  
  else if (data.type === 'streamChunk') {
    // Append chunk to the streaming div
    if (streamingDiv) {
      streamingDiv.textContent += data.chunk;
      // Auto-scroll to bottom
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  }
  
  else if (data.type === 'streamEnd') {
    // Mark as complete
    if (streamingDiv) {
      streamingDiv.classList.remove('streaming');
      streamingDiv.dataset.messageId = data.messageId;
    }
    streamingDiv = null;
  }
};

// Send message
function sendQuestion(text) {
  ws.send(JSON.stringify({
    type: 'sendMessage',
    question: text
  }));
}
```

## CSS for Streaming Effect

```css
.message.streaming {
  opacity: 0.9;
}

.message.streaming::after {
  content: '▋';
  animation: blink 1s step-end infinite;
  margin-left: 2px;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}
```

## Benefits of Streaming

1. **Better UX** - Users see the response being generated in real-time
2. **Perceived Speed** - Feels faster even though total time is similar
3. **Engagement** - Users stay engaged watching the response form
4. **Modern Feel** - Similar to ChatGPT and other modern AI chat interfaces

## Backward Compatibility

The old `messageResponse` event type is still supported for any existing clients that haven't been updated to handle streaming.

## Testing with Postman or wscat

```bash
# Install wscat
npm install -g wscat

# Connect to your WebSocket
wscat -c "ws://localhost:5000/ws/?token=YOUR_TOKEN"

# Send a message
{"type":"sendMessage","question":"What is diabetes?"}

# You'll receive:
# {"type":"streamStart","question":"What is diabetes?","timestamp":"..."}
# {"type":"streamChunk","chunk":"Diabetes ","timestamp":"..."}
# {"type":"streamChunk","chunk":"is a chronic ","timestamp":"..."}
# ... more chunks ...
# {"type":"streamEnd","messageId":"123","timestamp":"...","error":null}
```

## Error Handling

The streaming system handles errors gracefully:
- If OpenAI fails, an error message is sent via `streamEnd`
- The error is logged on the server
- The client receives the error and can display it appropriately

## Notes

- Streaming works only for real-time WebSocket connections
- If a user is offline, messages are saved to the database but streaming is not available
- Each chunk is sent immediately as it arrives from OpenAI
- The complete answer is saved to the database after streaming completes
