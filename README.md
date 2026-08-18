# NiroSync
**AI-Assisted Multilingual Healthcare Triage & Doctor Escalation Platform**

NiroSync is an intelligent healthcare platform that combines voice speech recognition, a deterministic pre-LLM safety engine, LLM reasoning, workflow orchestration, and a Django backend. It assists patients by evaluating symptoms in multiple languages (English, Hindi, Marathi, Hinglish), providing immediate guidance for routine concerns, and automatically escalating acute red-flag conditions to doctors through structured PostgreSQL appointment records and email alerts.

---

## Key Features

- **🎙️ Multilingual Voice Interaction:** Voice input transcription via OpenAI Whisper (STT) and local audio synthesis via gTTS & Pygame (TTS).
- **🌐 Transliteration Support:** Native handling for English, Devanagari Hindi/Marathi, and Romanized Hinglish/Marathi transliterations.
- **🛡️ Deterministic Pre-LLM Safety Cascade:** 4-tier engine (`CRISIS`, `EMOTIONAL`, `MILD`, `NORMAL`) evaluating inputs before LLM dispatch to guarantee zero-latency crisis protection.
- **🔍 Negation & Context Handling:** Sliding-window negation detection (`is_negated`) and third-person subject detection (`is_third_person`).
- **🤖 AI Reasoning & Orchestration:** Complex symptom reasoning powered by Google Gemini and orchestrated via n8n graph workflows.
- **📦 Structured JSON Output:** Gemini outputs a machine-readable JSON schema (`response`, `red_flag`, `recommended_specialty`) replacing fragile text markers like `[BOOK_DOCTOR]`.
- **🚨 Automated AI Red-Flag Escalation:** Triggered on `red_flag: true` via HTTP POST to Django backend `/api/ai/escalate/`.
- **👨‍⚕️ Dynamic Doctor Assignment:** Specialty matching (Cardiologist, Dermatologist, etc.) with General Physician fallback (returns 503 if unavailable).
- **💾 Atomic Database Persistence:** Simultaneous creation of `Appointment` and `MedicalSummary` records wrapped in `transaction.atomic()`.
- **📧 Doctor Email Dispatch:** Automatic SMTP consultation alert sent to the assigned doctor.
- **📅 Web Appointment Booking:** Integrated frontend modal interface (`book-appointment.html` / `book-appointment.js`) with CSRF protection.
- **🧪 19 Automated Django Tests:** Comprehensive test suite covering safety cascade, escalation API, authentication, and n8n graph structure.

---

## Architecture

```mermaid
flowchart TD
    User([User Voice / Text]) --> InputType{Voice or Text?}
    InputType -->|Voice| Whisper[Whisper STT]
    InputType -->|Text| SafetyEngine[Pre-LLM Safety Cascade]
    Whisper --> SafetyEngine

    SafetyEngine -->|CRISIS / EMOTIONAL / MILD| DirectResp[Local Direct Response]
    SafetyEngine -->|NORMAL| n8n[n8n + Gemini AI Agent]

    n8n --> StructOut[Structured JSON Output]
    StructOut --> RedFlagCheck{red_flag == true?}

    RedFlagCheck -->|false| DirectResp
    RedFlagCheck -->|true| Handover[n8n Handover Summarizer]

    Handover --> DjangoAPI[Django Escalation API /api/ai/escalate/]
    DjangoAPI --> DocMatch[Doctor Profile Matching]
    DocMatch --> AtomicDB[(PostgreSQL: Appointment + MedicalSummary)]
    AtomicDB --> Email[Doctor Email Notification]
```

---

## Engineering Highlights

- **Pre-LLM Safety Cascade:** High-risk crisis statements bypass the LLM and receive local, zero-latency hotline responses, preventing dependence on non-deterministic model output.
- **Machine-Readable AI Schema:** Replaced legacy free-form text sentinels (e.g., `[BOOK_DOCTOR]`) with explicit JSON boolean attributes (`red_flag: true/false`).
- **Session-Isolated Orchestration:** n8n workflow dynamically keys conversation memory using `sessionId` (`$json.body.sessionId`), preventing cross-user context contamination.
- **Django & PostgreSQL Source of Truth:** Application state, doctor availability, appointment scheduling, and email dispatch belong strictly to Django, keeping database records as the source of truth.
- **Authenticated Escalation API:** Service-to-service header authentication (`X-NiroSync-Service-Key`) secures the `/api/ai/escalate/` endpoint.
- **Atomic Database Operations:** Database writes run within `transaction.atomic()` blocks, ensuring no orphan `Appointment` records are created if summary generation fails.
- **Duplicate Escalation Protection:** Built-in 10-minute duplicate check per session prevents redundant database entries and doctor email spamming.

---

## Tech Stack

| Category | Technology |
| :--- | :--- |
| **Backend & Web** | Python 3.13, Django 5.1, PostgreSQL |
| **Speech Processing** | OpenAI Whisper (STT), gTTS & Pygame (TTS), FFmpeg |
| **AI Triage & Orchestration** | Google Gemini, n8n Workflow Automation |
| **Frontend UI** | HTML5, Vanilla CSS3, JavaScript (ES6+ Fetch / Async) |

---

## Project Structure

```text
Nirosync/
├── .env.example                                  # Environment template
├── Requirements.txt                               # Python dependencies
├── README.md                                      # Project documentation
├── Nirosync/
│   ├── app.py                                     # Standalone Voice Assistant client
│   ├── NiroSync AI.json                           # n8n AI workflow graph
│   └── Frontend Ai/
│       └── medassist/                             # Django Project Root
│           ├── manage.py
│           ├── core/                              # App models, views, templates & tests.py
│           └── medassist/                         # Django settings & URL configuration
```

---

## Quick Setup

1. **Clone repository:**
   ```bash
   git clone YOUR_GITHUB_REPOSITORY_URL
   cd Nirosync
   ```

2. **Create & activate virtual environment:**
   ```bash
   python -m venv venv
   # Windows: venv\Scripts\activate | Unix: source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r Requirements.txt
   ```

4. **Configure environment:**
   Copy `.env.example` to `.env` and fill in required environment variables (database credentials, Django secret, `N8N_WEBHOOK_URL`, `DJANGO_API_URL`, `N8N_SERVICE_KEY`, and SMTP credentials).

5. **Run database migrations:**
   ```bash
   cd "Nirosync/Frontend Ai/medassist"
   python manage.py migrate
   ```

6. **Configure n8n workflow:**
   Import `NiroSync AI.json` into n8n, configure Gemini credentials, set `N8N_SERVICE_KEY` and `DJANGO_API_URL` environment variables, and activate the workflow.

7. **Start applications:**
   ```bash
   # Terminal 1: Start Django Backend
   python manage.py runserver 8000

   # Terminal 2: Start Voice Assistant (from Nirosync/Nirosync)
   python app.py
   ```

---

## Testing

```bash
cd "Nirosync/Frontend Ai/medassist"
python manage.py test
python manage.py check
```

- **19 automated Django tests** passing cleanly (`0 errors`).
- **Coverage:** Pre-LLM safety cascade, negation detection, third-person crisis routing, escalation API authentication, doctor specialty matching, duplicate suppression, atomic rollback, web appointment booking, and n8n workflow structure.

---

## Known Limitations

- Heuristic rule-based safety cascade cannot replace NLU for rare dialects or complex sarcasm; ambiguous non-crisis inputs default safely to Gemini.
- Local Whisper CPU inference adds ~2.5–4.5s processing latency per audio turn.
- SMTP doctor email dispatches execute synchronously on the HTTP request thread.
- Educational and engineering prototype; not clinically validated or integrated with live hospital EHR systems.

---

## Disclaimer

> **Disclaimer:** NiroSync is an AI-assisted healthcare triage and decision-support prototype developed for educational and engineering purposes. It is not a substitute for professional medical advice, diagnosis, or emergency medical services.
