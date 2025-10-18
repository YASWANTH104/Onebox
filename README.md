# Onebox Assignment - Minimal Working Implementation

This repository contains a minimal, ready-to-run implementation for the Onebox email aggregator assignment.

## What is included
- Backend (TypeScript, Node.js) that:
  - Connects to up to 2 IMAP accounts using IDLE (imapflow).
  - Indexes emails into Elasticsearch.
  - Provides a `/search` endpoint to query emails.
  - Provides `/classify` endpoint and keyword-based classifier (OpenAI optional).
  - Sends Slack notifications and triggers external webhooks for 'Interested' emails.
- `docker-compose.yml` to run Elasticsearch locally.
- Postman collection to test the backend.
- `.env.example` with configuration.

## How to run (quick)
1. Start Elasticsearch:
   ```bash
   docker compose up -d
   ```
2. Backend:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # edit .env to add IMAP creds and optional OPENAI_API_KEY
   npm run dev
   ```
3. Use Postman import `backend/postman_collection.json` and set `{{baseUrl}}` to `http://localhost:3000`.

## Notes & Next steps
- Frontend scaffold included in `frontend/` (simple example). You can extend the UI to show search and labels.
- RAG / Suggested replies: example code scaffold included; requires OPENAI_API_KEY to enable.
- This is a minimal, readable foundation designed to be extended. Please review comments in `backend/src` files.

