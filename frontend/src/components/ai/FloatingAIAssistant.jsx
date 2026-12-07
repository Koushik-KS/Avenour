import { useEffect, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCpu,
  FiLoader,
  FiMaximize2,
  FiMessageSquare,
  FiMinimize2,
  FiPlus,
  FiRefreshCw,
  FiSend,
  FiX,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import { avenourApi, extractApiError } from "../../services/api";

export function FloatingAIAssistant({ pageTitle, pagePath }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isMinimized, isLoading]);

  const startFreshChat = () => {
    setConversationId(null);
    setMessages([]);
    setError(null);
    setLastFailedPrompt(null);
  };

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    setLastFailedPrompt(null);

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const data = await avenourApi.sendAiChat({
        message: trimmed,
        page_context: pageTitle,
        page_path: pagePath,
        conversation_id: conversationId,
      });

      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          disclaimer: data.disclaimer,
        },
      ]);
    } catch (err) {
      setError(extractApiError(err, "Unable to reach AVENOUR AI Assistant."));
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleRetry = () => {
    if (!lastFailedPrompt || isLoading) return;
    setMessages((prev) => prev.slice(0, -1));
    sendMessage(lastFailedPrompt);
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border border-cyan-400/50 bg-gradient-to-r from-charcoal-900 via-charcoal-850 to-charcoal-900 px-5 py-3 text-sm font-semibold text-cyan-300 shadow-glowCyan hover:border-cyan-300 hover:text-white transition-all"
        aria-label="Open Ask AI Assistant"
      >
        <FiMessageSquare className="h-4 w-4 text-cyan-400" />
        <span>Ask AI</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-charcoal-900/95 shadow-2xl backdrop-blur-xl transition-all ${
        isMinimized ? "w-80" : "h-[520px] w-[calc(100vw-2.5rem)] sm:w-96"
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-charcoal-950/80 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
            <FiCpu className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">AVENOUR AI</p>
            <p className="truncate text-[11px] text-cyan-400/90">
              Context: {pageTitle}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={startFreshChat}
            title="New conversation"
            aria-label="Start new conversation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-cyan-300"
          >
            <FiPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized((prev) => !prev)}
            aria-label={isMinimized ? "Expand AI chat" : "Minimize AI chat"}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-slate-100"
          >
            {isMinimized ? (
              <FiMaximize2 className="h-4 w-4" />
            ) : (
              <FiMinimize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close AI chat"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-red-400"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.length === 0 && (
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 text-xs leading-relaxed text-slate-300 space-y-2">
                <p className="font-semibold text-cyan-300">
                  Saved Personal Context Assistant
                </p>
                <p>
                  Ask about your logged records, body systems, or{" "}
                  <span className="text-white font-medium">{pageTitle}</span>.
                  Conversations are saved to your account history.
                </p>
                <Link
                  to="/ai-assistant"
                  onClick={() => setIsOpen(false)}
                  className="inline-block text-[11px] font-medium text-cyan-400 hover:underline"
                >
                  Open Full Conversation History
                </Link>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-cyan-500 text-slate-950 font-medium"
                      : "border border-slate-800 bg-charcoal-950/90 text-slate-200"
                  }`}
                >
                  {msg.content}
                </div>
                {msg.role === "assistant" && (
                  <span className="mt-1 px-1 text-[10px] text-slate-500">
                    AI-generated educational insight
                  </span>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-charcoal-950/70 px-3 py-2 text-xs text-cyan-300">
                <FiLoader className="h-3.5 w-3.5 animate-spin" />
                <span>Analyzing saved context...</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200 space-y-2">
                <div className="flex items-start gap-2">
                  <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-200 hover:bg-red-500/20"
                  >
                    <FiRefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-800 bg-charcoal-950/80 p-3"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your habits or body systems..."
                disabled={isLoading}
                className="input-field py-2 text-xs"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="btn-primary px-3 py-2"
              >
                <FiSend className="h-4 w-4" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
