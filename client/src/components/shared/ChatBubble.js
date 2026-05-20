import React from 'react';
import { FaFileAlt } from 'react-icons/fa';
import '../../styles/ChatBubble.css';

function ChatBubble({ message, isOwn }) {
  return (
    <div className={`chat-bubble ${isOwn ? 'own' : ''}`}>
      {!isOwn && <div className="sender">{message.sender?.name}</div>}
      <div className="bubble">
        {message.content && <div>{message.content}</div>}
        {message.fileUrl && (
          message.fileType?.startsWith('image') ? (
            <a href={message.fileUrl} target="_blank" rel="noreferrer">
              <img src={message.fileUrl} alt="attachment" className="chat-image" />
            </a>
          ) : (
            <a href={message.fileUrl} target="_blank" rel="noreferrer" className="file-link">
              <FaFileAlt /> {message.fileType || 'File'}
            </a>
          )
        )}
      </div>
      <div className="time">{new Date(message.sentAt).toLocaleString()}</div>
    </div>
  );
}

export default ChatBubble;
