# VeriGreen: AI-assisted CSRD pre-audit (demo)

Companion code for the Medium article
**"I Built an AI Pre-Audit Tool to Spot Greenwashing Risks Before CSRD Reporting"**.

Sign in, upload a sustainability report (PDF), and get a *preliminary* screening:
Regulatory Exposure Indicator, ESRS Checklist, greenwashing risk signals, Evidence Locker,
Fine Estimator, Remediation Plan, and a PDF export of the whole report.

> This is a local demo only. The output is AI-generated and is not legal advice.

## Stack

- **Backend:** Python 3.11, Flask, PyPDF2, PyJWT, Google Gemini
- **Frontend:** React + Vite, Tailwind CSS, Lucide React, html2pdf.js
- **Auth:** Amazon Cognito (`amazon-cognito-identity-js`)
- **External data:** NewsAPI, Wikipedia, Carbon Interface
- **Infra:** Docker Compose

## Run it

1. **Create a Cognito user pool** in the AWS console:
   - Choose *Single-page application* and set *Email* as the sign-in identifier.
   - The app client must have no client secret and allow `ALLOW_USER_SRP_AUTH`.
   - Note the **User pool ID** and the **Client ID**.
2. **Configure:**
   ```bash
   cp .env.example .env   # add GOOGLE_API_KEY, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID
   ```
3. **Start:**
   ```bash
   docker compose up --build
   ```
4. Open **http://localhost:8080**, create an account (Cognito emails you a code), and upload a report.

`NEWS_API_KEY` and `CARBON_INTERFACE_API_KEY` are optional. Without them the analysis still runs,
with fewer external signals.

## Notes

- Only the first 100,000 characters of the report are analysed. Gemini runs at `temperature=0.1`
  for consistent results.
- Every quote the model returns is checked against the PDF text. Any quote that doesn't match is
  labelled *"quote not verified"*.
- The sector CO₂ benchmark uses illustrative static values. Carbon Interface, when a key is set,
  adds the grid electricity emission factor.
- There is no database: each analysis lives in the browser. Download the PDF to keep it.
