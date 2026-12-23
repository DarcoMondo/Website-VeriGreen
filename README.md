# VeriGreen

## Introduction

**VeriGreen** is a web app that uses artificial intelligence to pre-audit a sustainability report before CSRD reporting. Upload a PDF and get a preliminary screening of ESRS disclosure gaps, greenwashing risk signals and suggested rewrites, so weak points can be fixed before the report is published. It is the companion demo for the Medium article *"I Built an AI Pre-Audit Tool to Spot Greenwashing Risks Before CSRD Reporting"*.

## Description

**VeriGreen** changes the way you review a sustainability report using AI:

- **ESRS Checklist**: Shows which disclosures appear present, partial or missing across the 10 ESRS standards, including Scope 1, 2 and 3 emissions and double materiality
- **Greenwashing Risk Signals**: Flags vague terms and unsubstantiated claims, quoting the report and explaining why each one was flagged
- **Evidence Locker**: Compares the report's claims with news, Wikipedia and a carbon benchmark, used as context and never as proof
- **Exposure & Remediation**: Gives a risk level with an illustrative exposure figure, and suggests a rewrite for each weak claim

Every quote the model returns is checked against the PDF text, and anything not found in the report is labelled "quote not verified". The full results can be downloaded as a PDF.

> VeriGreen is a local demo. Its output is AI-generated, preliminary, and not legal advice.

<div align="left">
  <img src="docs/img/verigreen-analysis-flow.png" alt="verigreen analysis flow" width="700"/>
</div>

### Technologies Used

#### Backend

- **[Flask](https://flask.palletsprojects.com/)**: Python web framework serving the analysis API
- **[PyPDF2](https://pypdf2.readthedocs.io/)**: Extracts the report text, with pdfplumber as a fallback
- **[PyJWT](https://pyjwt.readthedocs.io/)**: Verifies the Cognito token sent with every request

#### Frontend

- **[React](https://react.dev/)**: JavaScript library for the user interface
- **[Vite](https://vitejs.dev/)**: Build tool and development server
- **[Bootstrap](https://getbootstrap.com/)**: Stock components and styles
- **[html2pdf.js](https://ekoopmans.github.io/html2pdf.js/)**: Exports the results as a PDF in the browser

#### External Services

- **[Amazon Cognito](https://aws.amazon.com/cognito/)**: User sign-up and login
- **[Google Gemini](https://ai.google.dev/)**: AI model (Gemini 3.5 Flash) that analyses the report and returns structured JSON
- **[NewsAPI](https://newsapi.org/)**, **[Wikipedia](https://www.wikipedia.org/)** and **[Carbon Interface](https://www.carboninterface.com/)**: External context for the Evidence Locker (NewsAPI and Carbon Interface are optional)

## Getting started

Create a Cognito user pool in the AWS console first: choose *Single-page application*, use *Email* to sign in, and keep an app client with no client secret that allows `ALLOW_USER_SRP_AUTH`.

```bash
# Clone the repository
git clone https://github.com/DarcoMondo/Website-VeriGreen.git
cd Website-VeriGreen

# Configure environment variables
cp .env.example .env
# Fill in GOOGLE_API_KEY, COGNITO_REGION, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID
# Optional: NEWS_API_KEY, CARBON_INTERFACE_API_KEY

# Start both services with Docker Compose
docker compose up --build

# App: http://localhost:8080
```

<div align="left">
  <img src="docs/img/verigreen-docker.png" alt="verigreen docker architecture" width="400"/>
</div>

## Result
<div align="left">
<table>
  <tr>
    <td><img src="docs/img/verigreen-result.gif" alt="VeriGreen usage demo" width="600"/></td>
  </tr>
</table>
</div>
