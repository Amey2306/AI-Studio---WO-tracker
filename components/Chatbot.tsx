import React, { useState, useRef, useEffect } from 'react';
import { ChatBubbleIcon, CloseIcon, SendIcon, BotIcon, UserIcon, ChevronDownIcon } from './icons';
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
        className="fixed bottom-4 right-4 md:bottom-6 md:right-6 bg-sky-500 hover:bg-sky-600 text-white rounded-full p-3 md:p-4 shadow-lg transition-transform transform hover:scale-105 focus:outline-none z-50 flex items-center justify-center"
        aria-label="Toggle Chatbot"
      >
        {isOpen ? <CloseIcon className="w-6 h-6 md:w-8 md:h-8" /> : <ChatBubbleIcon className="w-6 h-6 md:w-8 md:h-8" />}
      </button>

      {isOpen && (
        <>
            {/* Mobile Backdrop */}
            <div className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-sm" onClick={() => setIsOpen(false)} />
            
            <div className="fixed bottom-0 left-0 right-0 h-[80vh] w-full rounded-t-2xl bg-slate-800 shadow-2xl flex flex-col z-40 border-t border-slate-700 md:bottom-24 md:right-6 md:left-auto md:w-full md:max-w-md md:h-[70vh] md:rounded-lg md:border md:border-slate-700 transition-all duration-300 ease-in-out">
            <header className="p-4 border-b border-slate-700 flex justify-between items-center rounded-t-2xl md:rounded-t-lg bg-slate-800 shrink-0">
                <div>
                    <h2 className="text-lg font-semibold text-white">Gemini Assistant</h2>
                    <p className="text-xs text-slate-400">Ask about projects or request changes.</p>
                </div>
                <button onClick={() => setIsOpen(false)} className="md:hidden text-slate-400 p-2 hover:text-white rounded-full hover:bg-slate-700">
                    <ChevronDownIcon className="w-6 h-6" />
                </button>
            </header>
            
            <main className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/30">
                {messages.length === 0 && (
                    <div className="text-center text-slate-500 text-sm mt-8 p-4">
                        <BotIcon className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                        <p>👋 Hi! I can help you track your work orders.</p>
                        <p className="mt-2 text-slate-400">Try asking: <br/>"Add an estimate to Godrej City"</p>
                    </div>
                )}
                {messages.map((msg) => (
                <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                    {msg.role === 'model' && <BotIcon className="w-6 h-6 text-sky-400 flex-shrink-0 mt-1" />}
                    <div className={`max-w-[85%] md:max-w-[80%] px-4 py-2 rounded-2xl ${msg.role === 'user' ? 'bg-sky-600 text-white rounded-tr-none' : 'bg-slate-700 text-slate-200 rounded-tl-none'}`}>
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                    </div>
                    {msg.role === 'user' && <UserIcon className="w-6 h-6 text-slate-400 flex-shrink-0 mt-1" />}
                </div>
                ))}
                {isLoading && (
                    <div className="flex items-start gap-3">
                        <BotIcon className="w-6 h-6 text-sky-400 flex-shrink-0 mt-1" />
                        <div className="max-w-xs px-4 py-3 rounded-2xl rounded-tl-none bg-slate-700">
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
            
            <footer className="p-3 border-t border-slate-700 bg-slate-800 shrink-0 pb-6 md:pb-3">
                <div className="flex items-center bg-slate-900 rounded-full border border-slate-700 px-2 py-1 focus-within:border-sky-500 focus-within:ring-1 focus-within:ring-sky-500/50 transition-all">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSend()}
                    placeholder="Ask Gemini..."
                    className="w-full bg-transparent p-3 text-slate-200 placeholder-slate-500 focus:outline-none text-sm"
                    disabled={isLoading}
                />
                <button onClick={handleSend} disabled={isLoading || !input.trim()} className="p-2 bg-sky-600 rounded-full text-white hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors shrink-0">
                    <SendIcon className="w-5 h-5" />
                </button>
                </div>
            </footer>
            </div>
        </>
      )}
    </>
  );
};

export default Chatbot;