# AI Greenwashing Risk Scanner - Descrizione Completa del Sistema

## 📋 Panoramica

**AI Greenwashing Risk Scanner** è una piattaforma B2B SaaS che analizza automaticamente i Sustainability Report (PDF) delle aziende per verificare la compliance con le direttive europee CSRD (Corporate Sustainability Reporting Directive) e Green Claims Directive 2026, identificando potenziali rischi di greenwashing e gap di compliance.

---

## 🏗️ Architettura Tecnica

### Stack Tecnologico

**Backend:**
- **Python 3.11** con **Flask** (framework web)
- **Gunicorn** (server WSGI per produzione)
- **PyPDF2** (estrazione testo da PDF)
- **Google Generative AI (Gemini 2.0 Flash)** (analisi AI del contenuto)
- **PyJWT** + **cryptography** (verifica token JWT AWS Cognito)

**Frontend:**
- **React 18** con **Vite** (build tool)
- **Tailwind CSS** (styling)
- **Axios** (chiamate HTTP)
- **React Router** (navigazione)
- **Lucide React** (icone)
- **Recharts** (grafici)
- **amazon-cognito-identity-js** (autenticazione AWS Cognito)
- **jwt-decode** (decodifica token JWT)
- **html2pdf.js** (generazione PDF)

**Infrastruttura:**
- **Docker** + **Docker Compose** (containerizzazione)
- **AWS Cognito** (autenticazione utenti)

---

## 🔄 Flusso Operativo Completo

### 1. **Autenticazione Utente**
- L'utente si registra/effettua login tramite **AWS Cognito**
- Il sistema verifica l'identità e genera un token JWT
- Tutte le chiamate API includono il token JWT nell'header `Authorization: Bearer <token>`
- Il backend verifica il token contro i JWKS pubblici di Cognito

### 2. **Upload del Report (Fase Intake)**
- L'utente carica un **PDF del Sustainability Report** dell'azienda (max 100MB)
- Inserisce informazioni aziendali:
  - Nome azienda
  - Settore industriale
  - Fatturato annuale (opzionale, usato per calcolare potenziali multe)

### 3. **Estrazione Testo dal PDF**
- Il backend usa **PyPDF2** per estrarre tutto il testo dal PDF
- Il testo estratto viene passato all'analisi AI (fino a 100,000 caratteri)

### 4. **Raccolta Dati Esterni (External Data Fetching)**

Il sistema chiama **3 API esterne** in parallelo:

#### a) **Carbon Interface API**
- **Endpoint**: `https://www.carboninterface.com/api/v1/estimates`
- **Scopo**: Ottiene benchmark di emissioni CO2 per settore industriale
- **Dati restituiti**: Media settoriale di emissioni (tCO2e per €1M di revenue)
- **Utilizzo**: Confronta le emissioni dichiarate dall'azienda con la media di settore

#### b) **NewsAPI**
- **Endpoint**: `https://newsapi.org/v2/everything`
- **Query**: `"{company_name} environmental fine OR scandal OR violation"`
- **Scopo**: Cerca notizie recenti su multe ambientali, scandali o violazioni
- **Dati restituiti**: Fino a 5 articoli con titolo, descrizione, URL
- **Utilizzo**: Verifica se ci sono contraddizioni tra i claim del report e notizie negative

#### c) **MediaWiki API (Wikipedia)**
- **Endpoint**: `https://en.wikipedia.org/api/rest_v1/page/summary/{company_name}`
- **Scopo**: Recupera informazioni storiche e controversie dell'azienda
- **Dati restituiti**: Riassunto azienda, URL pagina Wikipedia
- **Utilizzo**: Contesto storico per identificare potenziali contraddizioni

### 5. **Analisi AI con Google Gemini 2.0 Flash**

Il sistema invia a Gemini un prompt strutturato che include:
- Testo completo estratto dal PDF
- Dati esterni raccolti (benchmark, notizie, Wikipedia)
- Contesto aziendale (nome, settore, fatturato)

**Gemini analizza:**

#### a) **Compliance CSRD/ESRS**
Verifica la presenza di tutti i requisiti obbligatori:
- **ESRS 1**: Requisiti generali, periodo di reporting, scope di consolidamento
- **ESRS 2**: Governance, strategia, impact/risk/opportunity, metriche e target
- **E1-E5** (Ambiente):
  - E1: Cambiamento climatico (transition plan, emissioni Scope 1/2/3)
  - E2: Inquinamento (emissioni aria/acqua, rifiuti)
  - E3: Acqua e risorse marine
  - E4: Biodiversità ed ecosistemi
  - E5: Uso risorse ed economia circolare
- **S1-S4** (Sociale):
  - S1: Workforce aziendale
  - S2: Lavoratori nella supply chain
  - S3: Comunità colpite
  - S4: Consumatori e utenti finali
- **G1**: Business conduct, governance, due diligence
- **Double Materiality**: Valutazione sia dell'impatto azienda→ambiente che dei rischi→finanze
- **Dati Quantitativi**: Baseline, target, trend storici (minimo 3 anni), metodologie

#### b) **Rilevamento Greenwashing**
Cerca:
- **Claim vaghi senza prove**: "carbon neutral", "eco-friendly", "sustainable" senza dati LCA (Life Cycle Assessment)
- **Mancanza di dati quantitativi**: Dichiarazioni senza numeri verificabili
- **Contraddizioni**: Claim positivi vs. dati negativi o notizie di scandali

#### c) **Evidence Locker**
Crea confronti diretti:
- **"Your Claim"**: Cosa dice l'azienda nel report
- **"External Fact"**: Cosa dicono fonti esterne (notizie, benchmark, Wikipedia)
- **Verdict**: SUPPORTS / CONTRADICTS / UNCLEAR
- Include link alle fonti (URL articoli, Wikipedia, ecc.)

#### d) **Sanction Risk Assessment**
Calcola il livello di rischio (HIGH / MEDIUM / LOW) basato su:
- Numero di gap ESRS trovati
- Presenza di greenwashing
- Notizie negative trovate
- Stima potenziale multa: fino al **5% del fatturato annuale** (CSRD Art. 51)

#### e) **Remediation Plan**
Genera suggerimenti specifici:
- **Issue**: Problema identificato
- **Rationale**: Perché è un problema
- **Current Text**: Testo attuale nel report (problematico)
- **Suggested Text**: Testo corretto suggerito (con dati quantitativi e prove)

### 6. **Output del Report**

Il sistema restituisce un JSON completo con:

```json
{
  "companyName": "Nome Azienda",
  "sanctionRisk": {
    "level": "high|medium|low",
    "probability": 0.85,
    "estimatedFine": 5000000
  },
  "csrdGaps": {
    "scope1": {...},
    "scope2": {...},
    "scope3": {...},
    "doubleMateriality": {...},
    "esrs1": {...},
    "esrs2": {...},
    "e1_climate": {...},
    // ... tutti gli altri standard ESRS
  },
  "greenwashing": {
    "detected": true,
    "vagueTerms": ["carbon neutral", "eco-friendly"],
    "claims": [...]
  },
  "evidenceLocker": [
    {
      "corporateClaim": "Siamo carbon neutral",
      "externalFact": "Notizia: multa per emissioni nel 2022",
      "verdict": "CONTRADICTS",
      "source": "NewsAPI",
      "sourceUrl": "https://..."
    }
  ],
  "remediationPlan": [
    {
      "issue": "Claim vago senza prove",
      "rationale": "...",
      "currentText": "Siamo sostenibili",
      "suggestedText": "Abbiamo ridotto emissioni del 30% rispetto al 2020..."
    }
  ]
}
```

### 7. **Visualizzazione Dashboard**

Il frontend mostra:

#### Tab "Audit":
- **Sanction Risk Gauge**: Indicatore circolare del livello di rischio
- **Fine Estimator**: Stima multa potenziale (€)
- **Greenwashing Detection**: Lista claim problematici
- **ESRS Detailed Checklist**: Checklist completa con accordion espandibili per ogni standard
- **Evidence Locker**: Confronto claim vs. fatti esterni con link alle fonti

#### Tab "Remediation Plan":
- **Correction List**: Lista completa di suggerimenti di correzione
- **Current Text vs. Suggested Text**: Confronto side-by-side
- **Next Steps**: Azioni raccomandate

### 8. **Export PDF**

- L'utente clicca "Download full report"
- Il sistema apre automaticamente tutti gli accordion
- Genera un PDF completo (Dashboard + Remediation Plan) usando **html2pdf.js**
- Il PDF include tutto il contenuto analizzato, pronto per essere condiviso

---

## 🔐 Sicurezza e Autenticazione

### AWS Cognito Integration
- **User Pool ID**: `eu-west-1_bc6TsE1QK`
- **Client ID**: `2vjhb0pd3vmduifdu9tb54hpup`
- **Regione**: `eu-west-1`

**Funzionalità:**
- Registrazione utente con verifica email
- Login con email/password
- Recupero password (forgot password flow)
- Cambio password
- Cancellazione account
- Token JWT per autenticazione API

**Backend:**
- Verifica token JWT contro JWKS pubblici di Cognito
- Endpoint `/api/upload` protetto con decorator `@require_auth`
- Estrae informazioni utente dal token (email, sub, username)

---

## 📡 API Utilizzate

### 1. **Google Generative AI (Gemini 2.0 Flash)**
- **Tipo**: AI Language Model
- **Endpoint**: API Google Cloud
- **Uso**: Analisi del testo del PDF, verifica compliance, rilevamento greenwashing
- **Input**: Testo PDF (fino a 100K caratteri) + dati esterni + prompt strutturato
- **Output**: JSON strutturato con risultati audit

### 2. **Carbon Interface API**
- **Tipo**: Carbon Footprint Data
- **Endpoint**: `https://www.carboninterface.com/api/v1/estimates`
- **Autenticazione**: Bearer Token
- **Uso**: Benchmark emissioni CO2 per settore
- **Output**: Media settoriale emissioni

### 3. **NewsAPI**
- **Tipo**: News Aggregation
- **Endpoint**: `https://newsapi.org/v2/everything`
- **Autenticazione**: API Key
- **Query**: Ricerca articoli su multe/scandali ambientali
- **Output**: Lista articoli con titolo, descrizione, URL

### 4. **MediaWiki API (Wikipedia)**
- **Tipo**: Encyclopedia Data
- **Endpoint**: `https://en.wikipedia.org/api/rest_v1/page/summary/{company_name}`
- **Autenticazione**: Nessuna (pubblica)
- **Uso**: Informazioni storiche e controversie aziendali
- **Output**: Riassunto azienda, URL pagina

### 5. **AWS Cognito**
- **Tipo**: Authentication Service
- **Endpoint**: `https://cognito-idp.eu-west-1.amazonaws.com`
- **Uso**: Autenticazione utenti, gestione sessioni
- **Output**: Token JWT per autenticazione API

---

## 🎯 Casi d'Uso Principali

### 1. **Aziende che devono pubblicare report CSRD**
- Pre-check prima della pubblicazione ufficiale
- Identifica gap evidenti prima della revisione legale
- Suggerisce correzioni specifiche

### 2. **Consulenti Legali/Compliance**
- Tool di screening preliminare
- Evidenzia aree critiche da approfondire
- Risparmia tempo nella fase di analisi iniziale

### 3. **Investitori/Analisti ESG**
- Verifica rapida qualità del report
- Identifica potenziali rischi di compliance
- Confronto claim vs. realtà esterna

### 4. **Team Interni Aziendali**
- Pre-verifica prima di inviare a consulenti esterni
- Identifica problemi evidenti in autonomia
- Educational: capisce cosa richiede CSRD

---

## ⚠️ Limitazioni e Disclaimer

- **Non sostituisce consulenza legale**: Il tool è un assistente, non una garanzia legale
- **Accuracy AI**: L'AI può avere falsi positivi/negativi, sempre validare con esperti
- **PDF Extraction**: Funziona meglio con PDF testuali, meno con PDF scansionati
- **External Data**: Dipende dalla disponibilità di dati esterni (notizie, benchmark)
- **PoC Status**: È un Proof of Concept, non un prodotto di produzione finale

---

## 🚀 Deployment

Il sistema è containerizzato con Docker Compose:
- **Frontend**: Porta 5173
- **Backend**: Porta 5001 (interno 5000)
- **Networking**: Bridge network per comunicazione tra servizi
- **Environment Variables**: Caricate da file `.env` nella root

---

## 📊 Metriche e Output

Il sistema genera:
- **Sanction Risk Level**: HIGH / MEDIUM / LOW
- **Estimated Fine**: Stima in € (fino a 5% fatturato)
- **ESRS Compliance Score**: Checklist dettagliata per ogni standard
- **Greenwashing Score**: Numero di claim problematici identificati
- **Evidence Matches**: Confronti claim vs. fatti esterni
- **Remediation Items**: Suggerimenti specifici di correzione

---

## 🔄 Flusso Dati Completo

```
Utente → Login (Cognito) → Upload PDF + Info Azienda
  ↓
Backend: Estrae testo PDF (PyPDF2)
  ↓
Backend: Chiama 3 API esterne (Carbon, News, Wikipedia)
  ↓
Backend: Invia tutto a Gemini 2.0 Flash per analisi
  ↓
Gemini: Analizza PDF + Dati esterni → Genera JSON audit
  ↓
Backend: Restituisce JSON al frontend
  ↓
Frontend: Visualizza Dashboard con risultati
  ↓
Utente: Esporta PDF completo (html2pdf.js)
```

---

Questa è una descrizione completa e tecnica del sistema, adatta per essere condivisa con sviluppatori, stakeholder o investitori.

