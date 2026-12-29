# PaisaPal

PaisaPal is a responsive personal-finance dashboard for tracking expenses in Indian rupees, planning budgets and savings goals, building an emergency fund, and getting practical guidance from a Sarvam AI-powered financial coach.

The app combines a React/Vite frontend with an Express backend. Financial records are stored locally in the browser, while the backend uses SQLite to retain an audit log of outbound Sarvam AI requests.

## Table of contents

- [Key features](#key-features)
- [PaisaPal character profile](#paisapal-character-profile)
- [Pages and workflows](#pages-and-workflows)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick setup](#quick-setup)
- [Environment variables](#environment-variables)
- [Running the app](#running-the-app)
- [AI API endpoints](#ai-api-endpoints)
- [Data and storage](#data-and-storage)
- [Supported languages](#supported-languages)
- [Build and validation](#build-and-validation)
- [Troubleshooting](#troubleshooting)
- [Privacy and AI limitations](#privacy-and-ai-limitations)

## Key features

### Expense tracking

- Add and edit expenses with amount, description, category, date, payment method, and merchant.
- Use browser voice recording to dictate an expense in English or a supported Indian language.
- Review AI-extracted fields before saving; the recording can fill amount, description, category, date, payment method, and merchant.
- Search and filter transactions, including category-filter links from the dashboard.
- Edit or delete transactions from the transactions workflow.
- Seed data is provided for a ready-to-explore first dashboard.

### Dashboard analytics

- Overview cards for spending, income context, transaction count, and remaining budget.
- Custom date-range filtering for cards and summary charts.
- Daily monthly spending trend.
- Category spending pie chart.
- Weekly and year-on-year comparisons.
- Budget utilisation by category.
- Spending insights and plain-language observations.

### Budget planning

- Set an overall monthly budget or match it to the sum of category budgets.
- Configure category budgets and remove unwanted category limits.
- Browse previous and future months.
- See warning states at 75%, 90%, and 100% utilisation.
- Forecast month-end spending from elapsed time and current pace.
- Track a monthly savings goal and monthly income.
- Generate Sarvam 105B recommendations for category and overall budgets.
- Apply a selected recommendation or all recommendations in one action.

### Savings goals

- Create goals with a target amount, starting savings, and target date.
- Record deposits and withdrawals with notes.
- Automatically calculate remaining amount and required monthly contribution.
- Review total target, total saved, remaining amount, and overall progress.
- Generate AI savings suggestions based on active goals and recent spending.

### Emergency fund

- Configure monthly essential expenses and a 3-, 6-, or 9-month target.
- Use suggested essential spending based on expense categories.
- Set a monthly contribution plan.
- Record contributions and withdrawals with dates, reasons, and running balances.
- Review progress, target coverage, and whether the current plan is on schedule.
- Ask the AI advisor for contribution and target-month recommendations.

### AI financial coach

- Generate a structured financial report from the current month, budgets, goals, and emergency fund.
- Ask contextual follow-up questions from a conversational interface.
- Submit questions by text or browser voice recording.
- Request spoken answers; the app uses a Sarvam-generated audio response or browser speech synthesis when audio is unavailable.
- The coach uses only the snapshot supplied to it and says when a detail is unavailable.

### Multilingual experience

- Switch the interface between English and 10 Indian languages.
- Cache translations in browser local storage.
- Reapply translations as routes and dynamic content change.
- Use Sarvam Dictate with separate language selection for expense recording.

Supported UI languages:

English, Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, and Odia.

### Administration and observability

- View the latest outbound Sarvam AI calls from the server.
- Inspect call status, duration, timestamp, path, request body, and response body.
- Refresh the log view or retrieve a configurable number of entries.

## PaisaPal character profile

PaisaPal is the app's calm, practical, and encouraging Indian personal-finance guide.

| Attribute | Profile |
| --- | --- |
| Name | PaisaPal |
| Role | Personal-finance companion |
| Personality | Friendly, patient, practical, non-judgmental, and focused |
| Communication style | Short, clear, actionable explanations with an India-specific context |
| Currency context | Indian rupees (`₹` / `INR`) |
| Strengths | Budget pacing, realistic saving targets, category-level analysis, and everyday financial habits |
| Decision style | Evidence-based and grounded only in the user's supplied financial snapshot |
| Boundaries | Educational guidance rather than guaranteed results or professional financial advice |
| Voice | Warm but not flashy; uses direct amounts and achievable next steps |

PaisaPal avoids inventing income, spending, or balances that are not present in the data. The coach prioritises three things:

1. **Clarity:** explain what happened and why it matters.
2. **Control:** identify a realistic action for the next month.
3. **Confidence:** help the user plan without guilt or pressure.

Example coach tone:

> "You have spent 82% of your monthly food budget with several days left in the month. Consider keeping the next week's discretionary food spend below ₹1,500 and review the remaining budget before ordering in."

## Pages and workflows

| Route | Purpose |
| --- | --- |
| `/` | Financial dashboard, charts, date range, and budget overview |
| `/transactions` | Transaction list, category filtering, editing, and deletion |
| `/budgets` | Overall/category budgets, forecast, savings settings, and AI advisor |
| `/savings-goals` | Savings goals, contributions, withdrawals, and AI suggestions |
| `/emergency-fund` | Emergency-fund setup, progress, activity, and AI planning |
| `/financial-coach` | Financial report, text conversation, voice transcription, and audio response |
| `/expenses/new` | Voice/type-assisted and manual expense entry |
| `/expenses/:id/edit` | Edit an existing expense |
| `/admin/logs` | Sarvam AI API request and response log |

## Technology stack

### Frontend

- React 19
- React Router 7
- Vite 8
- Tailwind CSS 4
- Recharts
- Axios
- Lucide React
- Browser Local Storage
- Web Audio/MediaRecorder APIs

### Backend

- Node.js
- Express 5
- Native `fetch`
- `better-sqlite3`
- `dotenv`
- CORS
- Sarvam AI APIs

## Project structure

```text
PaisaPal/
|-- backend/
|   |-- database.js            # SQLite setup and AI log persistence
|   |-- server.js              # Express app and route registration
|   |-- test-stt.js            # Sarvam speech-to-text test script
|   |-- routes/
|   |   |-- ai.js              # Sarvam dictation, coaching, translation, and advice
|   |   `-- admin.js           # AI log retrieval
|   `-- services/
|       `-- sarvamAiLogger.js  # SQLite-backed request logger adapter
|-- frontend/
|   `-- src/
|       |-- App.jsx            # Application routes
|       |-- components/        # Feature and layout components
|       |-- context/           # Transactions, language, and toast state
|       |-- data/              # Seed transactions
|       |-- hooks/             # Voice recording hook
|       |-- pages/             # Route-level screens
|       |-- services/          # Browser storage and API clients
|       `-- utils/             # Budget, metrics, dates, and formatting
`-- README.md
```

## Prerequisites

- Windows 10/11, macOS, or Linux
- Node.js 20 or newer
- npm 10 or newer
- A microphone for voice features
- A current Sarvam AI API key
- A modern browser with `MediaRecorder` support

Microphone access is normally required to use voice features. In a browser, microphone recording is best supported on `localhost` or HTTPS.

## Quick setup

### 1. Clone the repository

```powershell
git clone https://github.com/ssvibitha/PaisaPal.git
cd PaisaPal
```

### 2. Configure the backend

```powershell
cd backend
npm install
```

Create `backend/.env`:

```dotenv
PORT=5000
SARVAM_API_KEY=your_sarvam_api_key
```

Verify the configured key with the included STT smoke test:

```powershell
node test-stt.js
```

The test script expects an audio fixture or includes the project-specific setup shown in [test-stt.js](backend/test-stt.js). If no valid fixture is configured, configure one before running the script.

### 3. Configure the frontend

From a second terminal:

```powershell
cd frontend
npm install
```

Create `frontend/.env` only if the backend is not running on `http://localhost:5000`:

```dotenv
VITE_API_URL=http://localhost:5000
```

For a Vite deployment, set `VITE_API_URL` in the deployment environment to the deployed
backend origin. The repository also includes:

- `frontend/.env.local`: local development backend (`http://localhost:5000`)
- `frontend/.env.production`: production backend (`https://paisapal-two.vercel.app`)
- `frontend/.env.example`: template for custom environments

Do not include a trailing slash in `VITE_API_URL`.

To keep one deployed frontend and backend origin separate, configure the backend with:

```dotenv
FRONTEND_URL=https://paisapal-two.vercel.app
```

The backend always permits `https://paisapal-two.vercel.app`, `http://localhost:5173`,
and `http://127.0.0.1:5173`, in addition to `FRONTEND_URL`.

### 4. Start both servers

Terminal 1:

```powershell
cd backend
npm run dev
```

Terminal 2:

```powershell
cd frontend
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`.

The backend health route is available at:

```text
http://localhost:5000/
```

## Environment variables

| Location | Variable | Required | Default | Purpose |
| --- | --- | --- | --- | --- |
| `backend/.env` | `SARVAM_API_KEY` | Yes for AI features | None | Authorises outbound Sarvam API requests |
| `backend/.env` | `PORT` | No | `5000` | Express API port |
| `frontend/.env` | `VITE_API_URL` | Local: yes; production: yes | Same-origin | Frontend API base URL |

Do not commit real API keys or `.env` files.

## Running the app

### Backend development server

```powershell
cd backend
npm run dev
```

The development command uses Nodemon. For a normal process:

```powershell
npm start
```

### Frontend development server

```powershell
cd frontend
npm run dev
```

### Frontend production build

```powershell
cd frontend
npm run build
npm run preview
```

## AI API endpoints

All AI routes are under `/api/ai`; the admin log route is under `/api/admin`.

| Method | Endpoint | Input | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/ai/dictate-expense` | Raw audio, `language_code`, `today` | Dictate and structure an expense |
| `POST` | `/api/ai/budget-recommendations` | Monthly budget and category snapshot | Get category and overall budget recommendations |
| `POST` | `/api/ai/emergency-fund-recommendations` | Emergency-fund and spending snapshot | Recommend contribution and coverage |
| `POST` | `/api/ai/translate-batch` | Text array and target language code | Translate UI text in batches |
| `POST` | `/api/ai/savings-goal-suggestions` | Goals and spending context | Suggest practical savings actions |
| `POST` | `/api/ai/financial-coach/report` | Financial snapshot | Generate a structured coach report |
| `POST` | `/api/ai/financial-coach/transcribe` | Raw question audio | Transcribe a spoken coach question |
| `POST` | `/api/ai/financial-coach/conversation` | Snapshot, message, and history | Return a contextual coach answer |
| `GET` | `/api/admin/logs?limit=100` | Optional `limit` from 1 to 500 | Retrieve recorded Sarvam API calls |

Voice dictation accepts audio bodies up to 10 MB. The backend allows common WebM, Ogg, WAV, MP3, MP4/M4A, AAC, FLAC, and AIFF MIME types.

## Data and storage

PaisaPal stores user-created finance data in browser `localStorage`; it does not require a database for the normal frontend workflow.

| Local Storage key | Data |
| --- | --- |
| `paisapal.transactions` | Expense records |
| `paisapal.budgets` | Category budgets |
| `paisapal.budgetSettings` | Overall monthly limit, savings goal, and monthly income |
| `paisapal.savingsGoals` | Savings goals and contribution history |
| `paisapal.emergencyFund` | Emergency-fund setup and activity |
| `paisapal.language` | Selected display language |
| `paisapal.translations.v1.<language>` | Cached page translations |

Browser data is specific to the browser profile and origin. Clearing site data removes these records.

The backend stores Sarvam API logs in:

```text
backend/data/paisa-pal.sqlite
```

The table includes timestamp, method, outbound path, status code, duration, request JSON, and response JSON. SQLite WAL files may also appear while the database is active.

## Build and validation

Frontend lint:

```powershell
cd frontend
npm run lint
```

Frontend production build:

```powershell
cd frontend
npm run build
```

Backend syntax/start check:

```powershell
cd backend
npm start
```

The backend package currently defines no automated `npm test` suite.

## Troubleshooting

### `Missing SARVAM_API_KEY`

- Confirm `backend/.env` exists.
- Confirm the key is named exactly `SARVAM_API_KEY`.
- Restart the backend after editing `.env`.

### `Could not reach the backend`

- Start Express with `npm start` or `npm run dev` in `backend/`.
- Confirm the backend is listening on port 5000.
- Set `VITE_API_URL` if the backend uses another host or port.
- Check that CORS and firewall settings allow the frontend origin.

### Microphone is not recording

- Allow microphone permission for the local app origin.
- Use `localhost`, HTTPS, or a browser-supported secure context.
- Confirm no other app is holding the microphone.
- Try a Chromium-based browser if recording behaves differently.

### No speech is detected

- Speak closer to the microphone and reduce background noise.
- Select the correct language or use auto-detection.
- Check the recording duration and 10 MB file limit.

### API key or rate-limit errors

- Verify the key is active and has the required Sarvam model access.
- Wait and retry when the API reports rate limiting.
- Review `/admin/logs` for status codes and response details.

### Dashboard data disappeared

Check whether browser local storage was cleared or the app origin/port changed. Local storage is origin-specific.

## Privacy and AI limitations

- Financial transactions, goals, and emergency-fund records remain in browser local storage.
- The frontend sends only the data needed for a requested AI feature to the backend.
- The backend forwards selected snapshots and audio to Sarvam AI and records outbound request metadata in SQLite.
- Voice recordings and AI prompts should be treated as personal data.
- AI output can be incomplete or incorrect and should be reviewed before acting.
- PaisaPal does not provide guaranteed investment returns, credit decisions, tax advice, or regulated financial advice.
