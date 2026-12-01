# SproutNote

A daylight-first workspace for teachers to manage classes and students, then turn weekly classroom observations into warm, copy-paste-ready parent messages with Azure OpenAI.

## Features

- **Draft Summary** — compose weekly notes, generate with AI, edit Subject / Header / Body / Footer, copy or save
- **Class Master** — CRUD classes; renaming syncs across students
- **Student Roster** — CRUD roster, class filters, sample classroom seed, shortcuts to draft/history
- **History Archive** — filter, inspect, revise, re-copy, or delete past summaries
- **Message Config** — templates with `$parent_name`, `$kid_name`, `$class_name`, `$week`, plus AI defaults

## Stack

- React + TypeScript + Tailwind CSS (Vite)
- Express (`server.ts`) → `POST /api/generate-summary` via Azure OpenAI (`gpt-4o-mini`)
- Firebase Auth (Google) + Cloud Firestore with ownership rules
- Local demo mode (localStorage) when Firebase env is not configured

## Setup

1. Copy env file and fill keys:

```bash
cp .env.example .env
```

2. Set at minimum:

```env
AZURE_OPENAI_API_KEY=your_azure_openai_api_key
AZURE_OPENAI_ENDPOINT=https://mendixaisoltius.openai.azure.com
AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini
```

3. (Optional) Add Firebase web app config (`VITE_FIREBASE_*`) and deploy `firestore.rules`.

4. Install & run:

```bash
npm install
npm run dev
```

- Web: http://localhost:5173  
- API: http://localhost:3001  

Without Firebase credentials, choose **Continue in local demo mode** on the login screen.

## Live

https://sproutnote-production.up.railway.app

## Firestore indexes

Queries filter by `teacherId` and order by name / `createdAt`. If the console prompts for composite indexes, create them for:

- `classes`: `teacherId` ASC + `className` ASC
- `students`: `teacherId` ASC + `studentName` ASC
- `students`: `teacherId` ASC + `className` ASC (rename sync)
- `summaries`: `teacherId` ASC + `createdAt` DESC
- `summaries`: `teacherId` ASC + `studentId` ASC + `createdAt` DESC

## Scripts

| Script        | Description                          |
|---------------|--------------------------------------|
| `npm run dev` | Vite + Express API together          |
| `npm run build` | Production frontend build          |
| `npm run start` | Production server (API + static)   |
