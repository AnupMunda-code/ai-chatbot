import { GoogleGenAI } from "@google/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  throw new Error(
    "Missing GEMINI_API_KEY environment variable. Add it to .env.local (see .env.example). " +
      "Get a free key at https://aistudio.google.com/apikey",
  );
}

/** Shared Google GenAI client (singleton across hot reloads in dev). */
declare global {
  var _gemini: GoogleGenAI | undefined;
}

export const gemini: GoogleGenAI =
  global._gemini ?? new GoogleGenAI({ apiKey: GEMINI_API_KEY });

if (process.env.NODE_ENV !== "production") {
  global._gemini = gemini;
}

export const CHAT_MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
export const CHAT_MAX_TOKENS = Number(process.env.GEMINI_MAX_TOKENS ?? "2048");

/** System prompt that defines the chatbot's persona. */
export const SYSTEM_PROMPT =
  "You are a friendly, concise live chat assistant embedded in a web app. " +
  "Answer the user's questions clearly and helpfully. Use Markdown for formatting " +
  "when it improves readability (lists, code blocks, bold), and keep replies focused.";
