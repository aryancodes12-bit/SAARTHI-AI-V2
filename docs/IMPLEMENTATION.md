# SaarthiAI — Implementation Guide

## 1. Stack
- **Frontend**: React 19 + Vite 7, React Router 7, Tailwind CSS
- **Backend**: Firebase (Auth, Firestore), Vercel serverless (`/api`), Firebase Functions (`/functions`)
- **AI**: `src/ai/claudeAgent.js` calls an LLM backend for chat; `lifeEventDetector.js`, `productRetriever.js`, `recommendationEngine.js` handle domain logic
- **Voice**: Vapi AI web SDK (`VoiceCallButton.jsx`)

## 2. Root Cause: Signup Not Working
There is **no `.env` / `.env.local` file anywhere in the project**, and Firebase
is initialized directly from `import.meta.env.VITE_FIREBASE_*` in
`src/firebase/config.js`. With those vars undefined, `initializeApp()` either
throws or produces an auth instance pointing at an invalid project, so every
call in `src/firebase/auth.js` (`signUpWithEmail`, `signInWithGoogle`, etc.)
fails silently or throws a caught, generic error.

**Fix applied:**
- Added `.env.example` documenting every required key.
- You must create `.env.local` (never commit it) with real values from
  **Firebase Console → Project Settings → General → Your apps → SDK config**,
  and enable **Email/Password** + **Google** providers under
  **Authentication → Sign-in method**.
- Also make sure Firestore has rules allowing an authenticated user to read/write
  their own `users/{uid}` and `chats/{uid}/messages/*` documents (see §5).

Without a real Firebase project wired up, sign up/sign in cannot work no matter
what UI code says — this is a configuration issue, not (only) a code bug.

## 3. Bug: Chat History Disappears on Navigation
**Root cause:** `ChatAgent.jsx` kept messages only in local `useState`. React
Router unmounts the component when you leave `/chat`, so all in-memory state is
destroyed. On return, it re-fetches from Firestore — if that read is slow,
fails (rules/network), or the write from the previous session hadn't finished
(`saveChatMessage` was called without `await`, "fire-and-forget"), the chat
looks empty or incomplete.

**Fix applied** (`src/pages/ChatAgent.jsx`, `src/firebase/firestore.js`):
1. Messages are now mirrored to `sessionStorage` (`saarthi_chat_<uid>`) on every
   update, and **hydrated from sessionStorage instantly on mount** — so
   navigating away and back never shows a blank chat, even before the Firestore
   round-trip resolves.
2. Firestore is still the source of truth long-term (fetched in the background
   and merged in), but the UI no longer flashes empty.
3. `saveChatMessage` calls are now awaited inside a fire-and-forget-safe wrapper
   with error logging so silent write failures are visible in the console
   instead of vanishing.
4. Added `deleteChatHistory(uid)` in `firestore.js` + a **"Clear chat"** action
   in the chat header (with a confirm step) that wipes both Firestore and the
   session cache.

## 4. New Features Added
- **Clear / delete chat** — trash icon in the chat header, confirms before
  deleting all messages for that user (Firestore + local cache).
- **Export conversation** — download icon exports the full chat as a
  timestamped `.txt` transcript (nice, tangible "wow" feature for a demo — an
  interviewer can literally download proof the AI advisor works).
- **Search within chat** — a small search box filters visible messages by
  keyword, useful once history gets long.

## 5. Firestore Rules (recommended — deploy via Firebase Console or CLI)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /chats/{uid}/messages/{msgId} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

## 6. Design System
See `DESIGN.md` for the new minimal visual language and how to roll it out
page-by-page. `Login.jsx` and `Signup.jsx` have been redesigned as the
reference implementation — reuse the same tokens/components elsewhere.

## 7. Suggested Next Steps
1. Wire up real Firebase env vars, test signup end-to-end.
2. Deploy the Firestore rules above.
3. Apply the minimal design tokens from `DESIGN.md` to `CustomerDashboard`,
   `Sidebar`, `Navbar`, and remaining pages (currently only auth pages + chat
   header are restyled).
4. Consider moving chat history to a proper cache layer (React Query) if you
   add more real-time features.
