"use client";

import {
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LogoutIcon from "@mui/icons-material/Logout";
import type { ConversationSummary } from "@/types";

interface Props {
  conversations: ConversationSummary[];
  activeId: string | null;
  userName: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onLogout: () => void;
}

export default function ConversationSidebar({
  conversations,
  activeId,
  userName,
  onSelect,
  onNew,
  onDelete,
  onLogout,
}: Props) {
  return (
    <Box
      sx={{
        width: 280,
        flexShrink: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRight: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ p: 2 }}>
        <Typography variant="subtitle1" fontWeight={700} mb={1.5}>
          AI Chatbot
        </Typography>
        <Button fullWidth variant="contained" startIcon={<AddIcon />} onClick={onNew}>
          New chat
        </Button>
      </Box>

      <Divider />

      <List sx={{ flex: 1, overflowY: "auto", py: 0 }}>
        {conversations.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
            No conversations yet.
          </Typography>
        )}
        {conversations.map((c) => (
          <ListItem
            key={c.id}
            disablePadding
            secondaryAction={
              <IconButton
                edge="end"
                size="small"
                aria-label="delete conversation"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(c.id);
                }}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            }
          >
            <ListItemButton selected={c.id === activeId} onClick={() => onSelect(c.id)}>
              <ListItemText
                primary={c.title}
                primaryTypographyProps={{ noWrap: true, fontSize: 14 }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Divider />

      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2 }}>
        <Typography variant="body2" noWrap title={userName}>
          {userName}
        </Typography>
        <IconButton aria-label="log out" onClick={onLogout} size="small">
          <LogoutIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Box>
  );
}
