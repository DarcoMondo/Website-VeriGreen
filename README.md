# VeriGreen

## Introduction

VeriGreen is an AI-assisted pre-audit tool that helps companies navigate EU CSRD (Corporate Sustainability Reporting Directive) and Green Claims Directive 2026 compliance. It analyzes sustainability reports to identify potential compliance gaps, flag greenwashing risks, and provide preliminary remediation suggestions before publication.

## Description

VeriGreen processes PDF sustainability reports using Google Gemini AI to check for mandatory ESRS disclosures, identify potential greenwashing signals, and cross-reference corporate claims against external data sources. The application provides an early-warning system that helps companies catch compliance issues before they become regulatory problems, saving time and reducing legal exposure.

Key features:
- Extract and analyze text from PDF sustainability reports
- Check for presence of mandatory ESRS disclosures (E1-E5, S1-S4, G1)
- Identify potential greenwashing risk signals (vague terms, unsubstantiated claims)
- Cross-reference corporate claims against external data (news, Wikipedia, benchmarks)
- Calculate theoretical regulatory exposure based on CSRD Article 51
- Generate preliminary remediation suggestions with before/after text comparisons
- Export comprehensive PDF reports with all findings

## Technologies Used

**Backend:**
- Python Flask
- PyPDF2 (PDF text extraction)


**Frontend:**
- React with Vite
- Tailwind CSS
- Lucide React (icons)
- html2pdf.js (PDF export)

**External Services:**
- AWS Cognito (authentication)
- Google Gemini API
- NewsAPI
- Wikipedia API (MediaWiki REST API)
- Carbon Interface API

**Infrastructure:**
- Docker & Docker Compose

## Getting Started

### Prerequisites

- Docker and Docker Compose installed
- Google Generative AI API key (for Gemini)
- NewsAPI key
- Carbon Interface API key
- AWS Cognito User Pool ID and Client ID

### Installation

1. Clone the repository:
```bash
git clone https://github.com/DarcoMondo/Website-VeriGreen.git
cd Website-VeriGreen
```

2. Create a `.env` file in the root directory:
```env
# Google Generative AI API Key
GOOGLE_API_KEY=your_google_api_key_here

# Carbon Interface API Key
CARBON_INTERFACE_API_KEY=your_carbon_interface_api_key_here

# News API Key
NEWS_API_KEY=your_news_api_key_here

# Flask Configuration
FLASK_ENV=production
FLASK_DEBUG=False

# AWS Cognito Configuration (Backend)
COGNITO_USER_POOL_ID=your_congito_user_pool_id_here
COGNITO_CLIENT_ID=your_congito_client_id_here
COGNITO_REGION=eyour_congito_region_here

# AWS Cognito Configuration (Frontend - must have VITE_ prefix)
VITE_COGNITO_USER_POOL_ID=your_congito_user_pool_id_here
VITE_COGNITO_CLIENT_ID=your_congito_client_id_here

# SEO: base URL for canonical, Open Graph, sitemap (optional; default: https://verigreen.ddns.net)
# VITE_APP_URL=https://your-production-domain.com

# Contact form: each submission is appended as one JSON line to a log file on the server
# Default: /var/log/verigreen-contact.log (bind-mounted from host in docker-compose)
# Override: CONTACT_LOG_FILE=/path/to/file.log
```

3. Start the application:
```bash
docker-compose up --build
```

4. Access the application:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5001`

### API Keys

- **Google Gemini API**: Get your key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- **NewsAPI**: Get your key from [News API](https://newsapi.org/register)
- **Carbon Interface API**: Get your key from [Carbon Interface](https://www.carboninterface.com/)
- **AWS Cognito**: Set up a User Pool in [AWS Cognito Console](https://console.aws.amazon.com/cognito/)

### Docker Commands

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild and restart
docker-compose up --build
```

## Project Structure

```
Website-VeriGreen/
├── backend/
│   ├── services/
│   │   ├── auditor_service.py    # Core analysis logic with Gemini
│   │   └── pdf_extractor.py      # PDF text extraction
│   ├── middleware/
│   │   └── auth.py               # AWS Cognito JWT verification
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

## User Journey

### Phase 1: Intake
- Upload PDF sustainability report
- Enter company details (name, industry, turnover)

### Phase 2: Scanning
- AI-powered analysis with progress indicators
- External data fetching (news, benchmarks, Wikipedia)

### Phase 3: Preliminary Assessment
- Regulatory exposure indicator
- ESRS checklist
- Contextual information (claims vs. external context signals)
- Illustrative maximum exposure estimator

### Phase 4: Remediation
- AI-assisted suggestions for further review
- Export preliminary assessment report

## Development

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

## Important Notes

- **Disclaimer**: This analysis is generated for informational and pre-audit purposes only. It does not constitute legal advice, certification, or a determination of regulatory compliance. Final assessment must be performed by qualified professionals.
- This is a PoC (Proof of Concept) - an AI-assisted early-warning and quality screening system
- API integrations may require adjustments based on actual API documentation
- PDF extraction works with standard PDFs (text-based)
- Gemini API responses are parsed as JSON - ensure proper error handling in production

## License

Proprietary - Internal Use Only
