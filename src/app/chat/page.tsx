"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, CircularProgress, Snackbar } from "@mui/material";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, authedFetch } from "@/lib/apiClient";
import ConversationSidebar from "@/components/ConversationSidebar";
import MessageList from "@/components/MessageList";
import MessageInput from "@/components/MessageInput";
import type { ChatMessage, ConversationSummary } from "@/types";

/**
 * Generate a unique id. `genId()` only exists in secure contexts
 * (https or localhost), so fall back to a random string when it's unavailable
 * (e.g. when the app is opened via a LAN IP over http).
 */
function genId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return genId();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function ChatPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Avoid a stale-closure on activeId inside the async send handler.
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;

  // Redirect unauthenticated visitors.
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  const loadConversations = useCallback(async () => {
    const data = await apiFetch<{ conversations: ConversationSummary[] }>(
      "/api/conversations",
    );
    setConversations(data.conversations);
    return data.conversations;
  }, []);

  // Initial load: fetch conversations and open the most recent one.
  useEffect(() => {
    if (!user) return;
    loadConversations()
      .then((list) => {
        if (list.length > 0) setActiveId(list[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load."));
  }, [user, loadConversations]);

  // Load messages whenever the active conversation changes.
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    let active = true;
    apiFetch<{ messages: ChatMessage[] }>(`/api/conversations/${activeId}`)
      .then((data) => {
        if (active) setMessages(data.messages);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load messages."));
    return () => {
      active = false;
    };
  }, [activeId]);

  const handleNew = useCallback(() => {
    setActiveId(null);
    setMessages([]);
  }, []);

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/conversations/${id}`, { method: "DELETE" });
        const remaining = conversations.filter((c) => c.id !== id);
        setConversations(remaining);
        if (activeId === id) {
          setActiveId(remaining[0]?.id ?? null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete.");
      }
    },
    [conversations, activeId],
  );

  const handleSend = useCallback(
    async (text: string) => {
      setError(null);
      setStreaming(true);

      // Ensure a conversation exists before sending.
      let convoId = activeIdRef.current;
      try {
        if (!convoId) {
          const created = await apiFetch<{ conversation: ConversationSummary }>(
            "/api/conversations",
            { method: "POST", body: JSON.stringify({ title: text.slice(0, 60) }) },
          );
          convoId = created.conversation.id;
          setActiveId(convoId);
          setConversations((prev) => [created.conversation, ...prev]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to start conversation.");
        setStreaming(false);
        return;
      }

      const userMsg: ChatMessage = {
        id: genId(),
        role: "user",
        content: text,
      };
      const assistantId = genId();
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: assistantId, role: "assistant", content: "", pending: true },
      ]);

      try {
        const res = await authedFetch("/api/chat", {
          method: "POST",
          body: JSON.stringify({ conversationId: convoId, message: text }),
        });

        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          throw new Error((data as { error?: string })?.error ?? "Chat request failed.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Parse complete SSE events (separated by a blank line).
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";

          for (const evt of events) {
            const line = evt.split("\n").find((l) => l.startsWith("data:"));
            if (!line) continue;
            const json = line.slice("data:".length).trim();
            if (!json) continue;
            const payload = JSON.parse(json) as {
              type: string;
              text?: string;
              error?: string;
            };

            if (payload.type === "delta" && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + payload.text } : m,
                ),
              );
            } else if (payload.type === "error") {
              throw new Error(payload.error ?? "The assistant failed to respond.");
            }
          }
        }

        // Mark assistant message as complete and refresh ordering/titles.
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, pending: false } : m)),
        );
        loadConversations().catch(() => {});
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      } finally {
        setStreaming(false);
      }
    },
    [loadConversations],
  );

  if (loading || !user) {
    return (
      <Box sx={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ height: "100vh", display: "flex", overflow: "hidden" }}>
      <ConversationSidebar
        conversations={conversations}
        activeId={activeId}
        userName={user.name}
        onSelect={setActiveId}
        onNew={handleNew}
        onDelete={handleDelete}
        onLogout={logout}
      />

      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <MessageList messages={messages} />
        <MessageInput onSend={handleSend} disabled={streaming} />
      </Box>

      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="error" onClose={() => setError(null)} variant="filled">
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
}
