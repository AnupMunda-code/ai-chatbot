# AI Live Chatbot

A full-stack, **live AI chatbot** built with the Next.js + MongoDB stack and
Material UI. The bot's brain is **Google Gemini** (free tier), and replies
**stream in token-by-token** over Server-Sent Events.

## Stack

| Layer        | Technology                                             |
| ------------ | ------------------------------------------------------ |
| Frontend     | Next.js 15 (App Router), React 19, **Material UI v6**  |
| Backend      | Next.js API routes (`src/app/api/**`)                  |
| Database     | MongoDB via **Mongoose**                               |
| Auth         | **JWT** (email/password, bcrypt-hashed)                |
| AI           | **Google Gemini** via `@google/genai` (streaming)      |
| API testing  | Postman collection in `postman/`                       |

## Features

- Email/password registration and login with JWT bearer tokens.
- Per-user conversations and message history persisted in MongoDB.
- Live streaming chat responses (SSE), with a typing indicator.
- Material UI interface: auth screens, conversation sidebar, chat window.
- Ready-to-import Postman collection that auto-saves the token and conversation id.

## Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend — Next.js / React / MUI"]
        UI["Login · Register · Chat UI"]
        Ctx["AuthContext (JWT in localStorage)"]
    end

    subgraph Server["Backend — Next.js API routes"]
        Auth["/api/auth/*"]
        Conv["/api/conversations"]
        Chat["/api/chat (SSE stream)"]
    end

    DB[("MongoDB\nUsers · Conversations · Messages")]
    AI["Google Gemini API"]

    UI -->|"fetch + Bearer JWT"| Auth
    UI -->|"fetch + Bearer JWT"| Conv
    UI -->|"fetch + Bearer JWT"| Chat
    Ctx -.->|attaches token| UI

    Auth -->|Mongoose| DB
    Conv -->|Mongoose| DB
    Chat -->|"save msg + history"| DB
    Chat -->|"stream reply"| AI
    AI -->|"text chunks"| Chat
    Chat -->|"SSE deltas"| UI
```

### Request flow when you send a message

```
You type a message  (Frontend / MUI)
  └─▶ POST /api/chat  with Bearer JWT      (Backend route)
        ├─ verify JWT
        ├─ save your message to MongoDB     (Message.create)
        ├─ load conversation history        (MongoDB)
        ├─ call Gemini, stream the reply     (Google Gemini)
        ├─ save the AI reply to MongoDB     (Message.create)
        └─ stream text chunks back ─────────▶ live typing effect in the browser
```

## Prerequisites

- **Node.js 18.18+** (tested on Node 22).
- A **MongoDB** database — either:
  - **MongoDB Atlas** free tier (recommended): create an M0 cluster at
    <https://www.mongodb.com/atlas>, then copy its connection string; or
  - a **local** MongoDB server listening on `mongodb://127.0.0.1:27017`.
- An **Google Gemini API key** (free, no credit card): <https://aistudio.google.com/apikey>.

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
#   then edit .env.local and set:
#     MONGODB_URI    (Atlas or local connection string)
#     JWT_SECRET     (any long random string; one is pre-filled for dev)
#     GEMINI_API_KEY (free key from https://aistudio.google.com/apikey)

# 3. Run the dev server
npm run dev
```

Open <http://localhost:3000>. You'll be redirected to **/login**; create an
account, then start chatting.

## Environment variables

| Variable               | Required | Description                                              |
| ---------------------- | -------- | -------------------------------------------------------- |
| `MONGODB_URI`          | yes      | MongoDB connection string.                               |
| `JWT_SECRET`           | yes      | Secret used to sign JWTs.                                |
| `JWT_EXPIRES_IN`       | no       | Token lifetime (default `7d`).                           |
| `GEMINI_API_KEY`       | yes      | Free Google Gemini API key.                              |
| `GEMINI_MODEL`         | no       | Model id (default `gemini-2.5-flash`).                   |
| `GEMINI_MAX_TOKENS`    | no       | Max output tokens per reply (default `2048`).            |

## API reference

All routes are JSON. Authenticated routes require an
`Authorization: Bearer <token>` header.

| Method | Path                          | Auth | Description                                  |
| ------ | ----------------------------- | ---- | -------------------------------------------- |
| POST   | `/api/auth/register`          | no   | Create account → `{ token, user }`.          |
| POST   | `/api/auth/login`             | no   | Log in → `{ token, user }`.                  |
| GET    | `/api/auth/me`                | yes  | Current user.                                |
| GET    | `/api/conversations`          | yes  | List the user's conversations.               |
| POST   | `/api/conversations`          | yes  | Create a conversation.                       |
| GET    | `/api/conversations/:id`      | yes  | Get a conversation's messages.               |
| DELETE | `/api/conversations/:id`      | yes  | Delete a conversation and its messages.      |
| POST   | `/api/chat`                   | yes  | Send a message; **streams** the reply (SSE). |
### `/api/chat` streaming format

The response is `text/event-stream`. Each event is a `data:` line containing JSON:

```
data: {"type":"delta","text":"Hello"}
data: {"type":"delta","text":" there"}
data: {"type":"done","messageId":"...","conversationId":"..."}
```

On failure a single `{"type":"error","error":"..."}` event is sent.

## Testing with Postman

1. Import `postman/AI-Chatbot.postman_collection.json`.
2. Run **Auth → Register** (or **Login**). The token is saved automatically to the
   `token` collection variable.
3. Run **Conversations → Create**. The new id is saved to `conversationId`.
4. Run **Chat → Send message (streaming)**. The streamed reply appears in the
   response body once complete.

The collection's `baseUrl` defaults to `http://localhost:3000`.

## Project structure

```
src/
  app/
    api/                 # backend route handlers
      auth/{register,login,me}/route.ts
      conversations/route.ts
      conversations/[id]/route.ts
      chat/route.ts      # streaming Gemini endpoint
    login/  register/  chat/   # pages
    layout.tsx  providers.tsx  theme.ts
  components/            # MUI chat UI
  context/AuthContext.tsx
  lib/                   # mongodb, auth (JWT), gemini client, api client
  models/                # Mongoose: User, Conversation, Message
postman/                 # Postman collection
```

## Notes

- Tokens are stored in `localStorage` on the client and sent as a bearer header.
- The chat UI reads the streaming response with `fetch` + `ReadableStream` (not
  `EventSource`, which can't attach an `Authorization` header).
- Replies are generated by Google Gemini (`gemini-2.5-flash` by default) and
  streamed to the UI chunk-by-chunk.
