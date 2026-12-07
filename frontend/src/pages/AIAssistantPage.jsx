import { useEffect, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCpu,
  FiInfo,
  FiLoader,
  FiMessageSquare,
  FiPlus,
  FiRefreshCw,
  FiSend,
  FiTrash2,
} from "react-icons/fi";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";

export function AIAssistantPage() {
  useDocumentTitle("AI Assistant");
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [listError, setListError] = useState(null);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState(null);
  const [lastContextUsed, setLastContextUsed] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const endRef = useRef(null);

  const loadConversations = async (selectId = null) => {
    setListLoading(true);
    setListError(null);
    try {
      const list = await avenourApi.listConversations();
      setConversations(list);
      const targetId = selectId || activeConversation?.id || list[0]?.id;
      if (targetId) {
        await openConversation(targetId);
      } else {
        setActiveConversation(null);
      }
    } catch (err) {
      setListError(extractApiError(err, "Failed to load AI conversations."));
    } finally {
      setListLoading(false);
    }
  };

  const openConversation = async (conversationId) => {
    setDetailLoading(true);
    setSendError(null);
    try {
      const detail = await avenourApi.getConversation(conversationId);
      setActiveConversation(detail);
    } catch (err) {
      setSendError(extractApiError(err, "Could not open conversation."));
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages?.length, sending]);

  const handleNewConversation = async () => {
    setSendError(null);
    try {
      const created = await avenourApi.createConversation({
        title: "New Conversation",
        page_context: "AI Assistant",
      });
      setActiveConversation(created);
      await loadConversations(created.id);
    } catch (err) {
      setSendError(extractApiError(err, "Failed to create conversation."));
    }
  };

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSendError(null);
    setLastFailedPrompt(null);
    setSending(true);

    try {
      let convId = activeConversation?.id;
      if (!convId) {
        const created = await avenourApi.createConversation({
          page_context: "AI Assistant",
        });
        convId = created.id;
      }

      const res = await avenourApi.sendConversationMessage(convId, {
        message: trimmed,
        page_context: "AI Assistant",
        page_path: "/ai-assistant",
      });

      setInput("");
      setLastContextUsed(res.context_used);
      const updatedDetail = await avenourApi.getConversation(convId);
      setActiveConversation(updatedDetail);
      const updatedList = await avenourApi.listConversations();
      setConversations(updatedList);
    } catch (err) {
      setSendError(extractApiError(err, "AI Assistant could not respond."));
      setLastFailedPrompt(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await avenourApi.deleteConversation(deleteTarget.id);
      const deletedId = deleteTarget.id;
      setDeleteTarget(null);
      if (activeConversation?.id === deletedId) {
        setActiveConversation(null);
      }
      await loadConversations();
    } catch (err) {
      setSendError(extractApiError(err, "Failed to delete conversation."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (listLoading) {
    return <LoadingState message="Loading your saved AI conversations..." />;
  }

  if (listError) {
    return <ErrorState message={listError} onRetry={() => loadConversations()} />;
  }

  const messages = activeConversation?.messages || [];

  return (
    <div className="space-y-4">
      <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
        <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <p className="text-xs leading-relaxed text-slate-300">
          AVENOUR AI answers strictly from your authenticated profile, saved
          lifestyle records, and body measurements stored in MongoDB. It
          identifies missing data honestly and provides educational physiology
          guidance rather than medical diagnoses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <aside className="glass-panel p-4 lg:col-span-4 flex flex-col gap-3 max-h-[650px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-white">
              Conversations ({conversations.length})
            </h3>
            <button
              type="button"
              onClick={handleNewConversation}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              <FiPlus className="h-3.5 w-3.5" />
              New Chat
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No saved conversations yet. Start a new chat or send a message.
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeConversation?.id;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-start justify-between gap-2 rounded-xl border p-3 transition ${
                      isActive
                        ? "border-cyan-400/60 bg-cyan-500/10"
                        : "border-slate-800 bg-charcoal-950/60 hover:border-slate-700"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openConversation(conv.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-slate-100">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {conv.last_message_preview || "Empty conversation"}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {conv.message_count} message(s)
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(conv)}
                      aria-label={`Delete conversation ${conv.title}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-charcoal-800 hover:text-red-400"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Chat Thread */}
        <section className="glass-panel lg:col-span-8 flex flex-col h-[650px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 bg-charcoal-950/70 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <FiCpu className="h-5 w-5 text-cyan-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {activeConversation?.title || "AVENOUR AI Assistant"}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Gemini-powered lifestyle & physiological education
                </p>
              </div>
            </div>
            {lastContextUsed && (
              <span className="hidden sm:inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-300">
                Profile: {lastContextUsed.profile_included ? "Yes" : "No"} | Logs:{" "}
                {lastContextUsed.lifestyle_included ? "Yes" : "No"}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {detailLoading ? (
              <LoadingState message="Loading conversation..." />
            ) : messages.length === 0 ? (
              <EmptyState
                icon={FiMessageSquare}
                title="Start Your Educational Conversation"
                description="Ask about your nutrition, sleep recovery, movement patterns, body systems, or 3D Human Digital Twin insights."
              />
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-cyan-500 text-slate-950 font-medium"
                        : "border border-slate-800 bg-charcoal-950/90 text-slate-200"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-slate-500">
                    {msg.role === "user"
                      ? "You"
                      : "AVENOUR AI Educational Response"}
                  </span>
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-charcoal-950/70 px-4 py-3 text-xs text-cyan-300">
                <FiLoader className="h-4 w-4 animate-spin" />
                <span>Consulting your saved profile & lifestyle context...</span>
              </div>
            )}

            {sendError && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3.5 text-xs text-red-200 space-y-2">
                <div className="flex items-start gap-2">
                  <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{sendError}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => sendMessage(lastFailedPrompt)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <FiRefreshCw className="h-3.5 w-3.5" />
                    Retry Message
                  </button>
                )}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Starter Prompts + Input */}
          <div className="border-t border-slate-800 bg-charcoal-950/80 p-4 space-y-3">
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {[
                  "Review my recent lifestyle records and identify missing data",
                  "How might my current sleep and sitting habits relate to recovery?",
                  "How do my logged habits connect to the 8 body systems?",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-lg border border-slate-700/80 bg-charcoal-850 px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AVENOUR AI about your lifestyle, body systems, or progress..."
                disabled={sending}
                className="input-field"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="btn-primary px-4 py-2.5"
              >
                <FiSend className="h-4 w-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Conversation"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Conversation"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
