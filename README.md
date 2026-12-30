# Sourcebook

Sourcebook is a study and research app inspired by Google's NotebookLM. You collect material on a topic in a notebook, then ask questions and get answers based only on that material.

> **Work in progress.** You can sign in, create notebooks, and add and read sources. Asking questions about them is not built yet. See [Status](#status).

## The idea

A general AI chatbot answers from everything it was trained on, so it is hard to tell where an answer came from. Sourcebook is meant to answer from the sources you choose, and show which source each answer came from.

1. **Create a notebook** for a topic, such as an exam, a project or a research question.
2. **Add sources:** PDFs, web pages, YouTube videos, or your own text and Markdown.
3. **Ask questions** and get answers with references to your sources.
4. **Study** with summaries, flashcards, quizzes and mind maps made from the same sources.

Steps 1 and 2 work today. Steps 3 and 4 are planned.

## Status

| Feature | Status |
|---|---|
| Google sign-in | Built |
| Create, edit, search and delete notebooks | Built |
| Add PDF, website, YouTube, text and Markdown sources | Built |
| Search, filter, read and delete sources | Built |
| Split sources into chunks and create embeddings | Code exists, not connected yet |
| Vector search with Qdrant | Runs in Docker, not connected yet |
| Chat with your sources | Planned |
| Summaries, flashcards, quizzes and mind maps | Planned |

New sources stay in the `PENDING` state for now, because the step that prepares them for search is not connected.

## How it works

```mermaid
flowchart LR
    client["React client"] -->|"JSON + session cookie"| server["Express server"]
    server --> pg[("PostgreSQL")]
    server --> google["Google sign-in"]
    server --> imports["Firecrawl, YouTube"]
    server --> cloud["Cloudinary"]
    server -.->|planned| openai["OpenAI"]
    server -.->|planned| qdrant[("Qdrant")]
```

**Adding a source (today):** the server checks that you own the notebook, gets the text and saves it in PostgreSQL. Websites are read with Firecrawl, YouTube videos through their captions, and PDFs with a text extractor. The original PDF file is stored on Cloudinary.

**Answering questions (planned):** this uses retrieval-augmented generation (RAG), which means finding the relevant text first and then giving it to an AI model.

1. Split each source into small, overlapping chunks.
2. Turn each chunk into an embedding, a list of numbers that represents its meaning.
3. Store the embeddings in Qdrant, labelled with their notebook.
4. When you ask a question, find the closest chunks in that notebook.
5. Send those chunks and the question to the AI model, and show the answer with its sources.

## Tech stack

| Part | Tools |
|---|---|
| Client | React 19, TypeScript, Vite, React Router, TanStack Query, Zustand |
| Styling | Tailwind CSS 4, shadcn/ui |
| Server | Node.js, Express 5, TypeScript, Zod |
| Sign-in | Better Auth with Google |
| Database | PostgreSQL 17, Prisma 7 |
| Importing sources | Firecrawl, `youtube-transcript`, `unpdf`, Cloudinary |
| AI and search (not connected yet) | OpenAI, Qdrant |

## Run it locally

### You need

- Node.js 24 or newer
- Docker
- A Google OAuth client, which is required for sign-in

These keys are only needed for the features that use them:

| Service | Needed for |
|---|---|
| Firecrawl | Importing websites |
| Cloudinary | Uploading PDFs |
| OpenAI | Embeddings, which are not connected yet |

### 1. Get the code and start the databases

```bash
git clone https://github.com/rajnishsingh1997/notebooklm.git
cd notebooklm
docker compose up -d
```

This starts PostgreSQL on port 5435 and Qdrant on port 6333. You can open the Qdrant dashboard at <http://localhost:6333/dashboard>.

### 2. Set up the server

```bash
cd server
npm install
cp .env.example .env
```

Fill in `server/.env`. The file explains each value. The server does not start without the database, client URL, Better Auth and Google settings.

In the Google Cloud Console, add this redirect URI to your OAuth client:

```
http://localhost:8080/api/auth/callback/google
```

Then create the database tables and start the server:

```bash
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The server runs at <http://localhost:8080>. Open <http://localhost:8080/health> to check it.

### 3. Set up the client

In a second terminal, from the project folder:

```bash
cd client
npm install
npm run dev
```

Open <http://localhost:5173> and sign in with Google.

If the server runs somewhere other than `http://localhost:8080`, set `VITE_SERVER_URL` in `client/.env`.

## Project structure

```
client/                 React app
  src/features/         One folder per feature: intro, workspaces, sources
  src/components/       Shared components
  src/pages/            Route pages and layouts
server/                 Express API
  prisma/               Database schema and migrations
  src/route/            URLs
  src/controller/       Check the input and send the response
  src/services/         Business rules and ownership checks
  src/repository/       Database queries
  src/lib/              Outside services, chunking and embeddings
docker-compose.yml      PostgreSQL and Qdrant for local development
```

The code calls a notebook a *workspace*.

## Roadmap

1. Connect chunking, embeddings and Qdrant, so new sources become searchable.
2. Add chat with answers that point to their sources.
3. Add summaries, flashcards, quizzes and mind maps.
4. Add tests and a deployment setup.
