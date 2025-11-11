
import React, { useState, useRef, useEffect } from 'react';
import { ChatBubbleIcon, CloseIcon, SendIcon, BotIcon, UserIcon } from './icons';
import { ChatMessage, Project, ProjectUpdateAction } from '../types';
import { sendMessageToChat, processActionWithGemini } from '../services/geminiService';

interface ChatbotProps {
  projects: Project[];
  onAction: (action: ProjectUpdateAction) => void;
}

const Chatbot: React.FC<ChatbotProps> = ({ projects, onAction }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
        const action = await processActionWithGemini(input, projects);
        let modelResponseText: string;
        
        if (action.command === 'ADD_ESTIMATE') {
            onAction(action);
            const { projectName, newEstimate } = action.payload;
            modelResponseText = `OK. I've added a new estimate for project '${projectName}'.`;
        } else if (action.command === 'NO_OP') {
            // If it's not an action, treat it as a general question
            modelResponseText = await sendMessageToChat(input, projects);
        } else {
             modelResponseText = "I wasn't able to process that action.";
        }
        
        const modelMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: modelResponseText };
        setMessages(prev => [...prev, modelMessage]);

    } catch (error) {
        console.error("Chatbot Error:", error);
        const errorMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: "Sorry, something went wrong." };
        setMessages(prev => [...prev, errorMessage]);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-sky-500 hover:bg-sky-600 text-white rounded-full p-4 shadow-lg transition-transform transform hover:scale-110 focus:outline-none z-50"
        aria-label="Toggle Chatbot"
      >
        {isOpen ? <CloseIcon className="w-8 h-8" /> : <ChatBubbleIcon className="w-8 h-8" />}
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-6 w-full max-w-md h-[70vh] bg-slate-800 rounded-lg shadow-2xl flex flex-col z-40 border border-slate-700">
          <header className="p-4 border-b border-slate-700">
            <h2 className="text-lg font-semibold text-white">Gemini Assistant</h2>
            <p className="text-sm text-slate-400">Ask about projects or request changes.</p>
          </header>
          
          <main className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                {msg.role === 'model' && <BotIcon className="w-6 h-6 text-sky-400 flex-shrink-0 mt-1" />}
                <div className={`max-w-xs md:max-w-sm px-4 py-2 rounded-lg ${msg.role === 'user' ? 'bg-sky-600 text-white' : 'bg-slate-700 text-slate-200'}`}>
                  <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                </div>
                {msg.role === 'user' && <UserIcon className="w-6 h-6 text-slate-400 flex-shrink-0 mt-1" />}
              </div>
            ))}
             {isLoading && (
                <div className="flex items-start gap-3">
                    <BotIcon className="w-6 h-6 text-sky-400 flex-shrink-0 mt-1" />
                    <div className="max-w-xs px-4 py-3 rounded-lg bg-slate-700">
                      <div className="flex items-center space-x-1">
                          <span className="w-2 h-2 bg-slate-400 rounded-full animate-pulse delay-0"></span>
                          <span className="w-2 h-2 bg-slate-400 rounded-full animate-pulse delay-200"></span>
                          <span className="w-2 h-2 bg-slate-400 rounded-full animate-pulse delay-400"></span>
                      </div>
                    </div>
                </div>
            )}
            <div ref={messagesEndRef} />
          </main>
          
          <footer className="p-3 border-t border-slate-700">
            <div className="flex items-center bg-slate-700 rounded-lg">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSend()}
                placeholder="e.g., 'Add estimate EST-123 for 50k to Godrej City'"
                className="w-full bg-transparent p-3 text-slate-200 placeholder-slate-400 focus:outline-none"
                disabled={isLoading}
              />
              <button onClick={handleSend} disabled={isLoading} className="p-3 text-sky-400 hover:text-sky-300 disabled:text-slate-500 disabled:cursor-not-allowed">
                <SendIcon className="w-6 h-6" />
              </button>
            </div>
          </footer>
        </div>
      )}
    </>
  );
};

export default Chatbot;
