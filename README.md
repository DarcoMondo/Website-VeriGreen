# AI Greenwashing Risk Scanner

A production-ready B2B SaaS PoC designed to protect companies from EU sanctions (CSRD & Green Claims Directive 2026).

## 🏗️ Architecture

- **Backend**: Python 3.11 + Flask + Gemini 1.5 Flash
- **Frontend**: React (Vite) + Tailwind CSS + Shadcn/UI
- **Orchestration**: Docker Compose

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- API Keys:
  - Google Generative AI (Gemini)
  - Carbon Interface API
  - NewsAPI

### Setup

1. **Clone and navigate to the project:**
   ```bash
   cd greenwash
   ```

2. **Configure environment variables:** (create `.env` in root – it is ignored by Git)
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Start services with Docker Compose:**
   ```bash
   docker-compose up --build
   ```

4. **Access the application:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5001

5. **Generate printable audit** via the dashboard “Stampa dashboard” button (Cmd+P) after the scan completes; this is the canonical PDF export and automatically formats the entire report.

## 📂 Project Structure

```
greenwash/
├── backend/
│   ├── services/
│   │   ├── auditor_service.py    # Core audit logic with Gemini
│   │   └── pdf_extractor.py      # PDF text extraction
│   ├── app.py                     # Flask API endpoints
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/                # Route pages
│   │   ├── components/           # Reusable components
│   │   ├── context/              # React context
│   │   └── hooks/                # Custom hooks
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

## 🔄 User Journey

### Phase 1: Intake
- Upload PDF sustainability report
- Enter company details (name, industry, turnover)

### Phase 2: Scanning
- AI-powered audit with progress indicators
- External data fetching (news, benchmarks, Wikipedia)

### Phase 3: Compliance Verdict
- Sanction risk gauge
- ESRS checklist
- Evidence locker (claims vs. facts)
- Fine estimator

### Phase 4: Remediation
- AI-generated correction suggestions
- Export audit-ready report

## 🛠️ Development

### Backend Development

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### Frontend Development

```bash
cd frontend
npm install
npm run dev
```

## 🔐 Environment Variables

Required environment variables:

- `GOOGLE_API_KEY`: Google Generative AI API key for Gemini
- `CARBON_INTERFACE_API_KEY`: Carbon Interface API key
- `NEWS_API_KEY`: NewsAPI key

## 📝 API Endpoints

- `GET /health` - Health check
- `POST /api/upload` - Upload PDF and run audit

## 🎨 Design System

- **Colors**: Slate & Emerald Green
- **UI Framework**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts

## ⚠️ Important Notes

- This is a PoC (Proof of Concept)
- API integrations may require adjustments based on actual API documentation
- PDF extraction works with standard PDFs (text-based)
- Gemini API responses are parsed as JSON - ensure proper error handling in production
- Use the dashboard “Stampa dashboard” button (Cmd+P) to export the final audit; the custom `generateAuditPdf` flow was removed in favor of browser printing for consistency.

## 📄 License

Proprietary - Internal Use Only

