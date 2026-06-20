# MindCode — AI Stress Pattern Decoder for Exam Students

MindCode finds **WHY** you're stressed — not just *that* you're stressed. It correlates daily journal entries + mood scores + exam context (subject studied, days until exam, sleep hours) to surface hidden stress triggers over time.

## Quick Start

```bash
npm install          # (no external deps needed)
```

Add your OpenAI API key to `.env.local`:
```
OPENAI_API_KEY=sk-...your-key-here...
```

Start the server:
```bash
npm run dev          # hot-reload mode
# or
npm start            # production mode
```

Open **http://localhost:3000**

## Features

| Tab | What it does |
|-----|-------------|
| 📝 **Daily Check-in** | Log mood (1-10), sleep, subject, days until exam, journal. AI returns a personalized reflection + coping suggestion. |
| 📊 **Pattern Insights** | After 5+ entries, AI analyzes all history to find correlations (e.g. "Sleep under 6h → mood drops 40%"). Line chart shows mood + sleep trends. |
| 💬 **Talk to MindCode** | AI chatbot with multi-turn memory. Knows your recent check-in data for personalized responses. |

## Safety

- Every response includes a `crisis_flag` from the AI model.
- If flagged: full-screen crisis override with Indian helplines (iCall, Vandrevala, AASRA, 112).
- Static "Need to talk?" button always visible in header.
- AI never diagnoses — only reflects feelings and suggests professional help.

## Tech Stack

- **Frontend**: Single HTML file — Tailwind CDN + Chart.js CDN + vanilla JS
- **Backend**: Pure Node.js HTTP server (zero dependencies)
- **AI**: OpenAI gpt-4o-mini with `response_format: json_object`
- **Storage**: Local `db.json` file
