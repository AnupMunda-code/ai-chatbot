"use client";

import { Avatar, Box, Paper, Stack } from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import type { ChatMessage } from "@/types";

export default function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <Stack
      direction="row"
      spacing={1.5}
      justifyContent={isUser ? "flex-end" : "flex-start"}
      sx={{ width: "100%" }}
    >
      {!isUser && (
        <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
          <SmartToyIcon fontSize="small" />
        </Avatar>
      )}

      <Paper
        elevation={0}
        sx={{
          maxWidth: "78%",
          px: 2,
          py: 1.25,
          bgcolor: isUser ? "primary.main" : "background.paper",
          color: isUser ? "primary.contrastText" : "text.primary",
          border: isUser ? "none" : "1px solid",
          borderColor: "divider",
          borderRadius: 2,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {message.content}
        {message.pending && message.content === "" && (
          <Box component="span" sx={{ opacity: 0.6 }}>
            …
          </Box>
        )}
      </Paper>

      {isUser && (
        <Avatar sx={{ bgcolor: "secondary.main", width: 36, height: 36 }}>
          <PersonIcon fontSize="small" />
        </Avatar>
      )}
    </Stack>
  );
}
