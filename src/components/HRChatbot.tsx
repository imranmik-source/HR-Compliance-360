import React, { useState, useEffect } from 'react';
import { MessageSquare, Bot, Sparkles, X, Settings, Check, RefreshCw } from 'lucide-react';

export default function HRChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [webhookId, setWebhookId] = useState(() => {
    const saved = localStorage.getItem('n8n_chatbot_webhook_id');
    if (!saved || saved === '{webhookId}' || saved.includes('{') || saved.trim() === '') {
      localStorage.setItem('n8n_chatbot_webhook_id', 'be31a452-4edd-42c8-b402-2c519bd735d1');
      return 'be31a452-4edd-42c8-b402-2c519bd735d1';
    }
    return saved;
  });
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Check if the current webhook ID is a valid configured one
  const isConfigured = webhookId && webhookId.trim() !== '' && !webhookId.includes('{webhookId}');

  const getProxyWebhookUrl = (id: string) => {
    const trimmed = id.trim();
    const baseOrigin = window.location.origin;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      try {
        const url = new URL(trimmed);
        const pathParts = url.pathname.split('/');
        const webhookIndex = pathParts.indexOf('webhook');
        if (webhookIndex !== -1 && pathParts[webhookIndex + 1]) {
          const uuid = pathParts[webhookIndex + 1];
          const host = url.host;
          return `${baseOrigin}/api/chat-proxy/${uuid}?host=${encodeURIComponent(host)}`;
        }
      } catch (e) {
        console.error('Error parsing custom full URL, using fallback:', e);
      }
    }
    // Default to the user's uuid on their standard n8n cloud domain
    return `${baseOrigin}/api/chat-proxy/${trimmed}`;
  };

  const autoOpenChat = () => {
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      // Search for n8n's launcher button or icon to trigger the click
      const chatRoot = document.getElementById('n8n-chat') || document.querySelector('.n8n-chat-widget');
      const launcherButton = chatRoot?.querySelector('button') || 
                             document.querySelector('.n8n-chat-button') || 
                             document.querySelector('.n8n-chat-launcher') ||
                             document.querySelector('#n8n-chat-widget button') ||
                             document.querySelector('[class*="chat-button"]') ||
                             document.querySelector('[class*="launcher"]');
      
      if (launcherButton) {
        console.log('[Chatbot] Found launcher button, triggering click to open chat');
        (launcherButton as HTMLButtonElement).click();
        clearInterval(interval);
      } else if (attempts > 50) { // Stop after 5 seconds
        console.warn('[Chatbot] Launcher button not found after 50 attempts');
        clearInterval(interval);
      }
    }, 100);
  };

  const handleInitializeChat = async (targetId: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const url = getProxyWebhookUrl(targetId);
      
      // Load stylesheet dynamically if not already present
      if (!document.querySelector('link[href*="@n8n/chat"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/style.css';
        document.head.appendChild(link);
      }

      // Add a safe global rejection wrapper to capture "Failed to fetch" errors gracefully
      const handleRejection = (event: PromiseRejectionEvent) => {
        if (event.reason && (String(event.reason).includes('fetch') || String(event.reason.message).includes('fetch'))) {
          console.warn('Caught background n8n fetch rejection:', event.reason);
          setErrorMessage('Could not connect to the n8n chatbot. Please check your Webhook URL or network connection.');
          event.preventDefault();
        }
      };
      window.addEventListener('unhandledrejection', handleRejection);

      // Dynamically import the n8n chat module
      // @ts-ignore
      const chatModule = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js');
      
      // Initialize the chat widget
      chatModule.createChat({
        webhookUrl: url
      });

      setIsInitialized(true);
      setIsOpen(false); // Close our helper setup modal as the official n8n widget is now rendered
      
      // Automatically expand/open the chat window
      autoOpenChat();
    } catch (err) {
      console.error('Error initializing n8n chatbot:', err);
      setErrorMessage('Failed to load the chatbot module. Please check your internet connection.');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-initialize on mount if a valid webhook ID is saved in localStorage
  useEffect(() => {
    if (isConfigured) {
      handleInitializeChat(webhookId);
    }
  }, []);

  const handleSaveAndConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookId.trim()) {
      setErrorMessage('Please enter a valid webhook ID or full URL.');
      return;
    }
    localStorage.setItem('n8n_chatbot_webhook_id', webhookId.trim());
    handleInitializeChat(webhookId.trim());
  };

  const handleReset = () => {
    localStorage.removeItem('n8n_chatbot_webhook_id');
    setWebhookId('be31a452-4edd-42c8-b402-2c519bd735d1');
    setIsInitialized(false);
    setErrorMessage(null);
    // Reload to clear the injected n8n DOM elements and style
    window.location.reload();
  };

  // If the official n8n chat has been successfully initialized, it will draw its own floating button.
  // We don't render our fallback launcher button in that case.
  if (isInitialized) {
    // Add a tiny floating "Reset Chatbot Config" option near the footer or settings,
    // but here we can just render a very unobtrusive settings reset button or nothing at all
    // to avoid layout pollution. Let's make a super small, elegant cog wheel next to the chat if we want,
    // or just let it be handled in settings.
    return (
      <button
        onClick={handleReset}
        title="Reset Chatbot Connection"
        className="fixed bottom-4 left-4 z-50 p-2 rounded-full bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all hover:scale-105"
      >
        <Settings size={14} />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Floating Action Button */}
      <button
        id="hr-chatbot-launcher"
        onClick={() => setIsOpen(!isOpen)}
        className="h-14 w-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/20 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer relative"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 text-[9px] text-slate-950 font-extrabold items-center justify-center">!</span>
          </span>
        )}
      </button>

      {/* Setup / Informative Popover */}
      {isOpen && (
        <div 
          id="hr-chatbot-setup-popover"
          className="absolute bottom-16 right-0 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl animate-fade-in-up space-y-4 text-slate-100"
        >
          {/* Popover Header */}
          <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Bot size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold tracking-tight text-slate-100 flex items-center gap-1.5">
                HR AI Assistant <Sparkles size={13} className="text-emerald-400 animate-pulse" />
              </h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Integrate your custom n8n Chatbot Agent</p>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="ml-auto text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSaveAndConnect} className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Activate the real-time HR & Statutory compliance assistant by entering your unique n8n Webhook ID below.
            </p>

            <div className="space-y-1.5">
              <label className="block text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                n8n Webhook ID or URL
              </label>
              <input
                type="text"
                value={webhookId}
                onChange={(e) => {
                  setWebhookId(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="e.g. 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/40 font-mono"
              />
            </div>

            {errorMessage && (
              <div className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-xl leading-normal">
                {errorMessage}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setWebhookId('be31a452-4edd-42c8-b402-2c519bd735d1'); // Set active production webhook ID
                  if (errorMessage) setErrorMessage(null);
                }}
                className="flex-1 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 font-bold py-2 px-3 rounded-xl text-xs transition-all cursor-pointer text-center"
              >
                Use Default ID
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-3 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/10"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Check size={13} />
                    Connect Agent
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Guide / Help */}
          <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-850 text-[10px] text-slate-500 leading-normal space-y-1">
            <p className="font-semibold text-slate-400">How to get your Webhook ID:</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Open your n8n Chat Trigger workflow.</li>
              <li>Copy the UUID from the Webhook URL.</li>
              <li>Paste it here and click Connect Agent.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
