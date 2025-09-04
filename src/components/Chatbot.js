import React, { useState, useRef, useEffect } from 'react';
import { sendChatMessage, fetchCryptoData } from '../services/api';
import DOMPurify from 'dompurify';

const SYSTEM_PROMPT = "You are StockyBot. Reply in 1-2 short sentences. No step-by-step reasoning or internal chain-of-thought.";

// helper: keep only first 1-2 sentences
const shortenReply = (text) => {
  if (!text) return '';
  // split on sentence enders, keep up to 2 sentences
  const parts = text.trim().split(/(?<=[.!?])\s+/);
  return parts.slice(0, 2).join(' ').trim();
};

// Simple markdown parser for basic formatting
const parseMarkdown = (text) => {
  if (!text) return '';
  
  return text
    // Bold: **text** or __text__
    .replace(/\*\*(.*?)\*\*|__(.*?)__/g, '<strong>$1$2</strong>')
    // Italic: *text* or _text_
    .replace(/\*([^\*]+)\*|_([^_]+)_/g, '<em>$1$2</em>')
    // Code: `code`
    .replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1 rounded text-sm">$1</code>')
    // Line breaks
    .replace(/\n/g, '<br />');
};

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm StockyBot, your crypto assistant. How can I help you today?",
      sender: 'bot',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const quickResponses = [
    "BTC price",
    "ETH analysis",
    "Market news",
    "Portfolio check"
  ];

  const handleSend = async () => {
    if (inputValue.trim()) {
      const newMessage = {
        id: messages.length + 1,
        text: inputValue,
        sender: 'user',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, newMessage]);
      const currentInput = inputValue;
      setInputValue('');
      setIsTyping(true);

      try {
        // pass the short system prompt as second arg - backend may use it if supported
        const response = await sendChatMessage(currentInput, { system: SYSTEM_PROMPT });

        setTimeout(() => {
          const raw = response?.response || "Sorry, I'm having trouble right now.";
          const short = shortenReply(raw);
          const botMessage = {
            id: messages.length + 2,
            text: short,
            sender: 'bot',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setMessages(prev => [...prev, botMessage]);
          setIsTyping(false);
        }, 400);
      } catch (error) {
        setTimeout(() => {
          const botMessage = {
            id: messages.length + 2,
            text: "I'm experiencing technical issues. Please try again.",
            sender: 'bot',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setMessages(prev => [...prev, botMessage]);
          setIsTyping(false);
        }, 400);
      }
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 1,
        text: "Hello! I'm StockyBot, your crypto assistant. How can I help you today?",
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const handleQuickResponse = (response) => {
    setInputValue(response);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Chat Window */}
      <div className={`mb-4 transition-all duration-300 ease-in-out ${
        isOpen 
          ? 'opacity-100 translate-y-0' 
          : 'opacity-0 translate-y-8 pointer-events-none'
      }`}>
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg w-80 h-[480px] flex flex-col">
          {/* Header */}
          <div className="bg-indigo-50 border-b border-gray-200 p-4 flex justify-between items-center rounded-t-lg">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm">🤖</span>
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">StockyBot</h3>
                <p className="text-xs text-gray-500">Crypto Assistant</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={handleClearChat}
                className="text-gray-500 hover:text-gray-700 transition-colors p-1"
                title="Clear chat"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.sender === 'bot' && (
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center mr-2 mt-1">
                    <span className="text-xs text-indigo-600">🤖</span>
                  </div>
                )}
                <div className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                  message.sender === 'user' 
                    ? 'bg-indigo-500 text-white rounded-br-none' 
                    : 'bg-white text-gray-700 rounded-bl-none border border-gray-200'
                } shadow-sm`}>
                  {message.sender === 'bot' ? (
                    <div 
                      className="whitespace-pre-line"
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(parseMarkdown(message.text))
                      }}
                    />
                  ) : (
                    <p className="whitespace-pre-line">{message.text}</p>
                  )}
                  <p className="text-xs opacity-70 mt-1 text-right">{message.timestamp}</p>
                </div>
                {message.sender === 'user' && (
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center ml-2 mt-1">
                    <span className="text-xs text-indigo-600">👤</span>
                  </div>
                )}
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center mr-2 mt-1">
                  <span className="text-xs text-indigo-600">🤖</span>
                </div>
                <div className="bg-white text-gray-700 px-3 py-2 rounded-lg rounded-bl-none border border-gray-200 shadow-sm">
                  <div className="flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Responses */}
          <div className="px-4 py-3 border-t border-gray-200 bg-white">
            <div className="flex flex-wrap gap-2">
              {quickResponses.map((response, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickResponse(response)}
                  className="text-xs bg-gray-100 hover:bg-indigo-100 text-gray-700 hover:text-indigo-700 px-2.5 py-1 rounded-lg transition-colors border border-gray-200"
                >
                  {response}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex space-x-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Message StockyBot..."
                className="flex-1 px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-300 text-gray-700 text-sm"
              />
              <button
                onClick={handleSend}
                disabled={!inputValue.trim()}
                className={`h-10 w-10 flex items-center justify-center rounded-lg transition-all ${
                  inputValue.trim()
                    ? 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-indigo-500 hover:bg-indigo-600 text-white w-14 h-14 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center relative"
      >
        <div className={`${isOpen ? 'hidden' : 'block'}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <div className={`${isOpen ? 'block' : 'hidden'}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        
        {/* Notification dot */}
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 rounded-full flex items-center justify-center">
          <span className="text-xs text-white animate-pulse">•</span>
        </div>
      </button>
    </div>
  );
};

export default Chatbot;