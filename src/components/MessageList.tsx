"use client";

import { useEffect, useRef } from "react";
import { Box, Stack, Typography } from "@mui/material";
import MessageBubble from "./MessageBubble";
import type { ChatMessage } from "@/types";

export default function MessageList({ messages }: { messages: ChatMessage[] }) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Keep the latest message in view as content streams in.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          p: 4,
        }}
      >
        <Typography variant="h6" color="text.secondary">
          Ask me anything to get started 👋
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, overflowY: "auto", p: { xs: 2, md: 3 } }}>
      <Stack spacing={2} sx={{ maxWidth: 860, mx: "auto" }}>
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        <div ref={bottomRef} />
      </Stack>
    </Box>
  );
}
