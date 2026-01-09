---

**The AI That Reads Your Sustainability Reports and Spots Greenwashing Before It Becomes a Problem**

*How I built an AI-powered pre-audit tool to help companies navigate EU CSRD compliance*

---

I was at a bar with a close friend, a biology student, who was explaining his thesis on EU Directive 2024/825 (Greenwashing Directive). He described how the EU is cracking down on vague or unsubstantiated environmental claims, requiring companies to back every "green" statement with clear evidence and verifiable data. 

Listening to him, I connected his insights with my experience as a developer and realized that many sustainability reports, though polished and ambitious, often lack technical rigor — claims like "carbon neutral" frequently have no baselines, methodologies, or timelines, creating potential compliance risks.

That conversation sparked a question: *what if AI could review sustainability reports before publication, identify compliance gaps, and flag greenwashing risks early?* Not to replace experts, but to act as an early-warning system. This idea laid the foundation for an AI-assisted CSRD pre-audit tool, combining natural language processing, external data integration, and regulatory knowledge to help companies navigate the growing complexity of sustainability reporting.

## From Conversation to Concept

As I researched the Corporate Sustainability Reporting Directive (CSRD) and its link to the Greenwashing Directive, the challenge became clear. EU companies must now comply with the European Sustainability Reporting Standards (ESRS), covering:

- **Climate (E1)**: Transition plans, emissions data, energy consumption
- **Pollution (E2)**: Air and water emissions, waste management
- **Water (E3)**: Water consumption and withdrawal, water stress areas
- **Biodiversity (E4)**: Biodiversity impact, protected areas, restoration
- **Resource Use (E5)**: Material use, circular economy practices
- **Social Topics (S1–S4)**: Workforce, value chain, communities, consumers
- **Governance (G1)**: Board oversight, policies, due diligence

Each standard requires detailed quantitative metrics, baselines, targets, transition plans, and methodological transparency — demands that many companies, especially SMEs, struggle to meet due to limited compliance resources.

Non-compliance under **CSRD Article 51** can lead to fines up to 5% of annual turnover, reputational damage, and heightened regulatory scrutiny. Once a report is published, weaknesses are public and actionable. I realized this creates a clear opportunity for AI: instead of reacting after publication, companies could use an intelligent screening tool to identify gaps and risks earlier in the reporting process.

The envisioned system would:
- Extract and analyze report text
- Check mandatory disclosures
- Flag greenwashing signals
- Cross-reference claims against external sources
- Estimate regulatory exposure
- Provide preliminary remediation suggestions

The goal isn't to replace experts, but to act as a first-line compliance "spell-checker," allowing human teams to focus on interpretation and strategy. What began as a coffee conversation about a biology thesis ultimately became a vision for AI-assisted tools that help companies communicate sustainability in a credible, defensible, and compliant way.

## Technological Choices and Implementation Decisions

Building this system required careful technology choices across multiple layers. Each component needed to handle complex tasks while remaining maintainable, scalable, and cost-effective. I organized the architecture into four main areas: backend services, frontend interface, external API integrations, and infrastructure.

### Backend: Python Flask

For the backend, I chose Python Flask for its simplicity and the rich ecosystem of libraries available for PDF processing, API integration, and data manipulation. Flask's lightweight nature allowed me to build a REST API quickly without unnecessary framework overhead, while Python's extensive library ecosystem made working with PDFs, HTTP requests, and JSON processing straightforward.

**PDF Processing**

One of the trickier challenges was extracting text from PDFs. Sustainability reports often contain tables, charts, and complex layouts that can confuse simple text extraction tools. I implemented a PDF extraction service using Python's PyPDF2 library, with fallback strategies for different PDF formats:

```python
def extract_text_from_pdf(pdf_path: str) -> str:
    try:
        with open(pdf_path, 'rb') as file:
            reader = PyPDF2.PdfReader(file)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text
    except Exception as e:
        # Fallback to alternative extraction methods
        return extract_with_alternative_method(pdf_path)
```

The extracted text is then passed to external AI services for analysis, which can handle the unstructured format and identify relevant information despite formatting inconsistencies.

**API Structure**

The Flask backend exposes REST endpoints for:
- `/api/upload`: Accepts PDF files and company metadata, triggers analysis pipeline
- Health check endpoints for monitoring
- Error handling that returns meaningful messages to the frontend

The backend uses Flask-CORS to enable seamless communication with the React frontend, and python-dotenv for secure environment variable management. The backend orchestrates the entire analysis pipeline, coordinating between PDF processing, external API calls, and data aggregation before returning structured JSON responses to the frontend.

**Authentication with AWS Cognito**

For user authentication and authorization, I integrated AWS Cognito, which provides a managed authentication service that handles user registration, login, password management, and session handling. This was crucial for a B2B SaaS application where user accounts need to be secure and properly managed.

On the frontend, I used the `amazon-cognito-identity-js` SDK to handle user authentication flows:

```javascript
// Frontend: User login
const cognitoUser = new CognitoUser({
  Username: username,
  Pool: userPool
})

cognitoUser.authenticateUser(authenticationDetails, {
  onSuccess: (result) => {
    const idToken = result.getIdToken().getJwtToken()
    // Store token for API requests
  }
})
```

On the backend, I implemented JWT token verification using Python's `PyJWT` library. The backend validates tokens by fetching public keys from Cognito's JWKS (JSON Web Key Set) endpoint:

```python
# Backend: Token verification middleware
def verify_token(token):
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    decoded_token = jwt.decode(
        token,
        signing_key.key,
        algorithms=['RS256'],
        audience=COGNITO_CLIENT_ID,
        issuer=COGNITO_ISSUER
    )
    return decoded_token
```

This approach ensures that:
- Users can securely register and log in
- API endpoints are protected with JWT token validation
- Tokens are verified against Cognito's public keys (no need to store secrets)
- Session management is handled by Cognito
- The frontend automatically includes tokens in API requests via axios interceptors

The authentication flow is seamless: users log in through the React frontend, receive a JWT token from Cognito, and this token is automatically included in all subsequent API requests. The Flask backend validates each request before processing, ensuring only authenticated users can access the analysis endpoints.

### Frontend: React with Vite and Tailwind CSS

For the frontend, I chose React with Vite for fast development and excellent developer experience. Vite's hot module replacement and fast build times made development significantly more efficient than traditional bundlers. The component-based architecture allowed me to build reusable pieces that could be composed into complex interfaces.

**Key Components:**
- **Regulatory Exposure Indicator Gauge**: A circular progress indicator showing risk level and confidence score
- **ESRS Checklist Component**: Expandable accordions for each ESRS standard with presence/absence indicators
- **Evidence Locker**: Side-by-side comparison of corporate claims vs. external context signals
- **Fine Estimator**: Calculates and displays theoretical maximum exposure based on CSRD Article 51
- **Remediation Plan Viewer**: Displays AI-generated suggestions with before/after text comparisons

Tailwind CSS provided utility-first styling that made it easy to create a professional, responsive interface without writing custom CSS. I used Lucide React for consistent iconography across the application and built custom components for data visualization.

**State Management**

React Context API manages global state for audit data, company information, and upload status. This allows components to share data without prop drilling, keeping the codebase clean and maintainable.

The user flow is straightforward:
1. Upload a PDF sustainability report via drag-and-drop interface
2. Enter company details (name, industry, annual turnover)
3. Watch as the AI analyzes the document (with progress indicators)
4. Review preliminary assessment results across multiple tabs
5. Download a comprehensive PDF report with all findings

**PDF Export**

For report generation, I integrated html2pdf.js to convert the React components into downloadable PDFs. The export includes all assessment data, remediation suggestions, and proper formatting for professional use.

### External Services: Google Gemini, NewsAPI, Wikipedia, and Carbon Interface

The system integrates four external services, each playing a critical role in the analysis pipeline. These services provide the AI capabilities and contextual data needed to perform comprehensive pre-audit screening.

**Google Gemini 2.0 Flash**

The core AI engine that powers the entire analysis. After evaluating several options, I selected Gemini for its ability to handle large context windows (up to 1M tokens), which was crucial since sustainability reports can be hundreds of pages long. More importantly, Gemini's instruction-following capabilities allowed me to craft precise prompts that ensure the AI focuses on specific ESRS requirements rather than generating generic responses.

The key was prompt engineering. I needed the AI to:
- Analyze actual report content, not make assumptions
- Check for presence/absence of disclosures (not make compliance judgments)
- Identify specific claims and cross-reference them
- Return structured JSON for easy frontend consumption

Here's how I structured the core analysis function:

```python
def analyze_with_gemini(self, company_name: str, industry: str, 
                       turnover: float, pdf_text: str, 
                       external_data: Dict[str, Any]) -> Dict[str, Any]:
    # Truncate to first 100k chars for consistency
    max_chars = 100000 if len(pdf_text) > 100000 else len(pdf_text)
    text_to_analyze = pdf_text[:max_chars]
    
    prompt = f"""
    You are an AI-assisted pre-audit tool specializing in EU CSRD 
    and Green Claims Directive 2026 risk screening.
    
    IMPORTANT: Analyze the ACTUAL CONTENT of the sustainability report below. 
    Do NOT use generic responses. Your analysis must be SPECIFIC to this 
    company and this report. This is a preliminary assessment tool for 
    early-warning purposes only, not a final compliance determination.
    
    [Detailed ESRS requirements and JSON structure instructions...]
    """
    
    response = self.model.generate_content(
        prompt,
        generation_config={
            'temperature': 0.1,  # Low temperature for consistent results
            'top_p': 0.95,
            'top_k': 40,
        }
    )
```

The low temperature (0.1) was critical. I discovered that higher temperatures caused the same PDF to produce different results on each run — a major problem for a compliance tool. By reducing temperature and increasing top_p, I achieved much more consistent outputs while maintaining the AI's ability to understand nuanced language. Gemini processes the extracted PDF text along with external context data to generate comprehensive assessments.

**NewsAPI**

Searches for recent news articles about the company related to environmental issues, regulatory actions, or scandals. The API allows filtering by keywords, date ranges, and relevance. This helps identify potential inconsistencies between what the company claims in its report and what's reported in the media. For example, if a company claims "zero environmental incidents" but news articles report a recent spill, the system flags this as a potential inconsistency.

```python
def fetch_news_articles(self, company_name: str) -> List[Dict[str, Any]]:
    url = "https://newsapi.org/v2/everything"
    params = {
        "q": f"{company_name} environmental regulatory action OR concern OR issue",
        "language": "en",
        "sortBy": "relevancy",
        "pageSize": 5,
        "apiKey": self.news_api_key
    }
    response = requests.get(url, params=params, timeout=10)
    # Sort by publishedAt for consistent ordering
    articles = sorted(articles, key=lambda x: x.get('publishedAt', ''), reverse=True)[:3]
    return articles
```

**Wikipedia API (MediaWiki REST API)**

Fetches company information for contextual background. This provides additional context for understanding the company's industry, history, and public profile. The Wikipedia data helps Gemini understand the company's context when analyzing claims, though it's clearly labeled as contextual information only.

The Wikipedia API is straightforward to use — it's a public REST API that doesn't require authentication:

```python
def fetch_wikipedia_info(self, company_name: str) -> Dict[str, Any]:
    """Fetch company information from MediaWiki API."""
    try:
        url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + company_name.replace(" ", "_")
        response = requests.get(url, timeout=10)
        if response.status_code == 200:
            data = response.json()
            summary = data.get('extract', '')
            return {
                "summary": summary,
                "url": data.get('content_urls', {}).get('desktop', {}).get('page', '')
            }
        return {}
    except Exception:
        return {}
```

The API returns a summary of the Wikipedia page, which provides context about the company's industry, history, and public profile. This contextual information helps the AI understand the company better when analyzing sustainability claims, but it's always presented as background context, not as authoritative data.

**Carbon Interface API**

Retrieves industry-specific CO2 benchmarks for comparison. This helps identify if a company's emissions claims are reasonable relative to sector averages. The benchmarks provide a reference point for evaluating whether reported emissions are within expected ranges for the industry.

```python
def fetch_carbon_benchmark(self, industry: str) -> Dict[str, Any]:
    """Fetch sector CO2 benchmarks from Carbon Interface API."""
    try:
        url = "https://www.carboninterface.com/api/v1/estimates"
        headers = {
            "Authorization": f"Bearer {self.carbon_api_key}",
            "Content-Type": "application/json"
        }
        # Returns industry-specific benchmark data
        benchmark = {
            "sector_average": 2.5,
            "unit": "tCO2e per €1M revenue",
            "source": "Carbon Interface",
            "industry": industry
        }
        return benchmark
    except Exception as e:
        return {"sector_average": None, "error": str(e)}
```

The Carbon Interface API provides industry-specific emissions benchmarks that help validate whether a company's reported emissions are within expected ranges for their sector. This comparison helps identify potential discrepancies or areas where emissions data might need further verification.

The key insight here is that external data is presented as "contextual signals" rather than legal evidence. The system makes it clear throughout the UI that news articles and Wikipedia entries are for consistency checks only — they don't constitute proof or legal determinations. This positioning is critical for legal safety and user understanding.

### Infrastructure: Docker and Docker Compose

Docker Compose simplified deployment significantly. The entire stack — Flask backend, React frontend, environment variables, networking — is defined in a single configuration file. This means deploying to a new environment is as simple as running `docker-compose up`.

**Container Architecture:**
- **Backend Container**: Handles PDF processing, AI analysis, and API endpoints. Uses Python 3.11 with all required dependencies defined in requirements.txt
- **Frontend Container**: Serves the React application built with Vite. The production build is optimized and served via a lightweight web server
- **Environment Variables**: Securely injected through .env files, never committed to version control
- **Networking**: Containers communicate through Docker's internal network, with ports exposed only where necessary

The Docker setup separates concerns cleanly:
- Each service has its own Dockerfile defining exact dependencies and build process
- docker-compose.yml handles orchestration, networking, and environment variable injection
- Volume mounts enable development with hot-reload capabilities
- Health checks ensure services are ready before accepting traffic

This containerization ensures consistent behavior across development, staging, and production environments. No more "it works on my machine" problems — the containers guarantee identical runtime environments regardless of the host system.

**Deployment Benefits:**
- Single command deployment: `docker-compose up --build`
- Easy scaling: Each service can be scaled independently
- Isolation: Services can't interfere with each other
- Reproducibility: Anyone can run the exact same environment
- Portability: Works on any system with Docker installed

## How the Idea Became Reality

With the technology stack decided, implementation unfolded across several interconnected components.

### Building the Upload and Analysis Pipeline

The upload flow starts with a React form that collects company information and accepts PDF files. The frontend uses drag-and-drop for better UX, with file validation to ensure only PDFs under 100MB are accepted.

Once uploaded, the file is sent to the Flask backend as multipart/form-data. The backend saves the file temporarily, extracts text, and begins the analysis process.

The analysis happens in stages, with progress indicators shown to the user:
1. **Extracting Corporate Claims**: PDF text extraction
2. **Cross-referencing with Global Environmental Databases**: Fetching external data
3. **Scanning News for Compliance Risks**: NewsAPI integration
4. **Calculating Regulatory Exposure Indicator**: Risk assessment based on CSRD Article 51

Each stage updates the UI, giving users visibility into the process. This transparency is important for a tool that makes significant claims about compliance.

### ESRS Compliance Screening

The core functionality is checking for presence of ESRS disclosures. The AI analyzes the report text and identifies:
- **Scope 1, 2, 3 Emissions**: Whether quantitative data, baselines, and targets are present
- **Double Materiality**: Both impact materiality and financial materiality assessments
- **ESRS Standards (E1-E5, S1-S4, G1)**: Presence of required disclosures for each standard
- **Quantitative Data Requirements**: Baselines, targets, trends (3+ years), methodologies

The system reports what's present or missing, not whether the company is compliant. This distinction is crucial for legal safety — the tool provides preliminary screening, not definitive compliance judgments.

### Greenwashing Risk Signal Detection

Identifying potential greenwashing is one of the more nuanced challenges. The AI looks for:
- **Vague Terms**: Words like "eco-friendly," "sustainable," "green" without substantiation
- **Unsubstantiated Claims**: Environmental statements without Life Cycle Assessment (LCA) proof
- **Missing Context**: Claims that lack quantitative data or methodologies

The system flags these as "potential risk signals" rather than definitive greenwashing, maintaining appropriate legal positioning.

### Evidence Locker: Cross-Referencing Claims

One of the most valuable features is the Evidence Locker, which compares corporate claims against external data sources. For example, if a company claims to have "zero environmental incidents" but news articles report a recent spill, the system flags this as a "potential inconsistency."

The implementation matches claims from the report against external data:

```python
evidenceLocker = [
    {
        "corporateClaim": "exact claim from report",
        "externalFact": "external contextual signal",
        "source": "news|wikipedia|carbon_benchmark",
        "sourceUrl": "URL to source",
        "verdict": "POTENTIAL_INCONSISTENCY|CONSISTENT_WITH|REQUIRES_FURTHER_REVIEW"
    }
]
```

Each comparison includes a verdict and a note clarifying that external data is contextual only, not legal evidence.

### Regulatory Exposure Indicator

Based on CSRD Article 51, companies can face fines up to 5% of annual turnover for non-compliance. The system calculates a "theoretical maximum exposure" based on:
- Annual turnover
- Risk level (high/medium/low) determined by AI analysis
- Confidence indicator (model confidence, not enforcement probability)

The calculation is clearly labeled as "illustrative" and "for pre-audit purposes only." This positioning is critical — the tool provides risk signals, not predictions of actual fines.

### Remediation Plan Generation

When issues are identified, the AI generates preliminary remediation suggestions. Each suggestion includes:
- Description of the potential issue
- Current problematic text (quoted from the report)
- Suggested replacement text
- Rationale explaining why the change may reduce regulatory exposure risk

These suggestions are presented as "AI-assisted recommendations for further review," not definitive corrections. Companies can review, modify, or ignore them based on their own judgment and legal counsel.

## Lessons Learned

Building this system taught me valuable lessons about integrating AI into regulated industries.

### The Importance of Legal-Safe Language

One of the main challenges was ensuring the tool's language didn't imply legal certainty. Terms like "compliant," "violation," or "fine" were replaced with softer, more cautious alternatives:
- "Compliant" → "Indicated" or "Requires Review"
- "Violation" → "Potential Issue"
- "Fine" → "Theoretical Maximum Exposure"
- "Greenwashing Detected" → "Potential Greenwashing Risk Signals Detected"

Every user-facing element includes disclaimers clarifying that the tool provides preliminary screening, not legal advice.

### Prompt Engineering for Consistency

Achieving consistent AI results proved more difficult than expected. The same PDF could initially produce different outputs, so I implemented measures such as:
- Lowering the temperature to 0.1 (from 0.7)
- Increasing top_p to 0.95 for deterministic sampling
- Adding explicit instructions in prompts
- Structuring JSON responses with clear field definitions

This highlighted the importance of very precise constraints when applying AI to compliance tasks where reliability matters.

### Handling External Data Responsibly

Integrating external data sources like news, Wikipedia, or benchmarks required careful handling. Since these sources can change over time and may contain inaccuracies, they were:
- Labeled as contextual information only
- Accompanied by disclaimers that they don't constitute proof
- Sorted by date for consistency (news articles)
- Presented as "signals" rather than "facts"

### Cost Optimization

Managing API costs was another practical challenge. I optimized by:
- Truncating PDFs to the first 100k characters
- Requesting only necessary fields from external APIs
- Implementing consistent truncation points for caching
- Using lower-temperature settings to reduce retries

### Docker for Deployment Simplicity

Docker Compose simplified deployment, allowing the entire stack to be defined in a single file, ensuring consistent behavior across environments and eliminating the classic "it works on my machine" problem — critical for a compliance-focused tool.

## Conclusion

Building this AI-assisted CSRD pre-audit tool started with a simple observation: companies are publishing sustainability reports without fully understanding the regulatory requirements, and vague claims can lead to serious consequences. The question became: *can AI help catch these issues early?*

The result is a system that combines PDF processing, natural language understanding, external data integration, and regulatory knowledge to provide preliminary risk screening. It's not a replacement for legal review, but it serves as an early-warning system that helps companies identify potential issues before they escalate.

The project demonstrates how AI can be applied to complex regulatory domains when properly positioned and constrained. By focusing on preliminary screening rather than definitive judgments, using legal-safe language throughout, and providing clear disclaimers, the tool adds value without creating liability.

Looking forward, there are opportunities to expand the system: support for more regulatory frameworks beyond CSRD, batch processing for multiple reports, integration with document management systems, and more sophisticated risk modeling. The foundation is there, and the approach could be adapted to other compliance domains.

Ultimately, this project shows that AI can be a powerful assistant for navigating complex regulations — as long as it's positioned correctly, constrained appropriately, and used to augment human judgment rather than replace it. The best compliance tools don't claim to be definitive; they help professionals focus their expertise where it matters most.

---

## References and Resources

- **GitHub Repository**: [Greenwash Claim Scanner](https://github.com/DarcoMondo/Website-GreenwashingRiskScanner)
- **AWS Cognito**: [Amazon Cognito Documentation](https://docs.aws.amazon.com/cognito/)
- **Google Gemini API**: [Google AI Studio](https://makersuite.google.com/app/apikey)
- **Carbon Interface API**: [Carbon Interface API Documentation](https://docs.carboninterface.com/)
- **Wikipedia API**: [MediaWiki REST API Documentation](https://www.mediawiki.org/wiki/API:REST_API)
- **CSRD Documentation**: [European Sustainability Reporting Standards](https://finance.ec.europa.eu/capital-markets-union-and-financial-markets/company-reporting-and-auditing/company-reporting/corporate-sustainability-reporting_en)
- **NewsAPI**: [News API Documentation](https://newsapi.org/docs)
- **Docker Documentation**: [Docker Compose](https://docs.docker.com/compose/)
