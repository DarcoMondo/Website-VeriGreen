import os
import google.generativeai as genai
import requests
import json
import logging
from typing import Dict, List, Any
from datetime import datetime, timezone

# 1. Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class AuditorService:
    def __init__(self):
        self.google_api_key = os.getenv('GOOGLE_API_KEY')
        self.carbon_api_key = os.getenv('CARBON_INTERFACE_API_KEY')
        self.news_api_key = os.getenv('NEWS_API_KEY')
        
        self.model = None

        if not self.google_api_key:
            logger.error("GOOGLE_API_KEY is missing from environment variables.")
            return

        try:
            genai.configure(api_key=self.google_api_key)
            
            # First, try to list available models
            available_models = []
            try:
                for model in genai.list_models():
                    if 'generateContent' in model.supported_generation_methods:
                        model_name = model.name.replace('models/', '')
                        available_models.append(model_name)
                        logger.info(f"Found available model: {model_name}")
            except Exception as e:
                logger.warning(f"Could not list models: {e}. Trying default models...")
            
            # Models to try (in order of preference)
            models_to_try = []
            
            # Add available models first if we found any
            if available_models:
                # Prefer models with "pro" or "flash" in name
                pro_models = [m for m in available_models if 'pro' in m.lower()]
                flash_models = [m for m in available_models if 'flash' in m.lower()]
                other_models = [m for m in available_models if m not in pro_models + flash_models]
                models_to_try = pro_models + flash_models + other_models
            else:
                # Fallback to common model names (try various formats)
                models_to_try = [
                    'gemini-pro',
                    'models/gemini-pro', 
                    'gemini-1.5-flash',
                    'models/gemini-1.5-flash',
                    'gemini-1.5-pro',
                    'models/gemini-1.5-pro',
                    'gemini-pro-vision',
                    'models/gemini-pro-vision'
                ]

            logger.info(f"Trying models in order: {models_to_try[:5]}...")  # Log first 5 to avoid spam
            
            for model_name in models_to_try:
                try:
                    self.model = genai.GenerativeModel(model_name)
                    # Verify model is actually usable by checking its attributes
                    if hasattr(self.model, '_model_name') or hasattr(self.model, 'model_name'):
                        logger.info(f"Successfully initialized: {model_name}")
                        break
                    else:
                        logger.warning(f"Model {model_name} created but may not be valid")
                        # Try to use it anyway
                        break
                except Exception as e:
                    error_msg = str(e)[:200]
                    logger.warning(f"Could not initialize {model_name}: {error_msg}")
                    continue

            if not self.model:
                logger.error("Failed to initialize any Gemini model. Check API quota or network.")
            else:
                logger.info(f"Final model selected: {type(self.model)}")

        except Exception as e:
            logger.critical(f"Critical error during AI configuration: {e}", exc_info=True)
    
    def fetch_carbon_benchmark(self, industry: str) -> Dict[str, Any]:
        try:
            # Placeholder for actual API logic
            benchmark = {
                "sector_average": 2.5,
                "unit": "tCO2e per €1M revenue",
                "source": "Carbon Interface",
                "industry": industry
            }
            return benchmark
        except Exception as e:
            logger.error(f"Error fetching carbon benchmark: {e}")
            return {"sector_average": None, "error": str(e)}
    
    def fetch_news_articles(self, company_name: str) -> List[Dict[str, Any]]:
        if not self.news_api_key:
            logger.warning("News API key missing. Skipping news fetch.")
            return []
        try:
            url = "https://newsapi.org/v2/everything"
            params = {
                "q": f"{company_name} environmental regulatory action",
                "language": "en",
                "sortBy": "relevancy",
                "pageSize": 5,
                "apiKey": self.news_api_key
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status() # This triggers an error for 4xx/5xx responses
            
            data = response.json()
            articles = data.get('articles', [])
            return sorted(articles, key=lambda x: x.get('publishedAt', ''), reverse=True)[:3]
        except Exception as e:
            logger.error(f"News API Error for {company_name}: {e}")
            return []
    
    def fetch_wikipedia_info(self, company_name: str) -> Dict[str, Any]:
        try:
            url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + company_name.replace(" ", "_")
            response = requests.get(url, timeout=10)
            if response.status_code == 200:
                data = response.json()
                return {
                    "summary": data.get('extract', ''),
                    "url": data.get('content_urls', {}).get('desktop', {}).get('page', '')
                }
            return {}
        except Exception as e:
            logger.error(f"Wikipedia API Error: {e}")
            return {}
    
    def analyze_with_gemini(self, company_name: str, industry: str, turnover: float, 
                           pdf_text: str, external_data: Dict[str, Any]) -> Dict[str, Any]:
        
        if not self.model:
            logger.error("Cannot run analysis: Model not initialized.")
            return self._get_fallback_analysis(company_name, turnover)

        # Construct comprehensive prompt for analysis
        news_summary = ""
        if external_data.get('news_articles'):
            news_summary = "\n\nRecent News Articles:\n"
            for article in external_data['news_articles'][:3]:
                news_summary += f"- {article.get('title', 'N/A')}: {article.get('description', 'N/A')[:200]}...\n"
        
        wikipedia_summary = external_data.get('wikipedia', {}).get('summary', '')
        
        # Build prompt sections
        pdf_section = pdf_text[:8000] if pdf_text else "No text extracted"
        
        wiki_section = ""
        if wikipedia_summary:
            wiki_section = f"\n\nWIKIPEDIA SUMMARY:\n{wikipedia_summary[:500]}"
        
        # Build prompt with proper escaping
        prompt = f"""You are an expert CSRD (Corporate Sustainability Reporting Directive) auditor analyzing a sustainability report.

Company: {company_name}
Industry: {industry}
Annual Turnover: €{turnover:,.0f}

EXTRACTED PDF TEXT (first 8000 characters):
{pdf_section}
{wiki_section}
{news_summary}

Analyze this sustainability report and provide a comprehensive assessment. Consider:
1. Compliance with ESRS standards (ESRS 1, ESRS 2, E1-E5, S1-S4, G1)
2. Greenwashing risk signals (vague claims, unsubstantiated statements, misleading language)
3. Regulatory exposure level based on gaps and issues found
4. Specific remediation items needed — for EACH remediation item you MUST include:
   - "issue": what the problem is
   - "rationale": why it's a problem (cite the relevant ESRS standard)
   - "currentText": quote the ACTUAL problematic text from the PDF (or describe what is missing)
   - "suggestedText": provide a concrete, CSRD-compliant replacement or addition text
   - "priority": "high", "medium", or "low"
   - "esrsStandard": which ESRS standard applies (e.g. "ESRS E1", "ESRS S1")

You MUST return a valid JSON object with this structure. The confidenceIndicator must be calculated based on actual issues found:
- 0.0 to 0.3 = low risk (few or minor issues)
- 0.4 to 0.6 = medium risk (moderate issues)
- 0.7 to 1.0 = high risk (severe or many issues)

Return ONLY the JSON object, no markdown code blocks, no explanations. Start with {{ and end with }}.

Example structure:
{{
  "regulatoryExposureIndicator": {{
    "confidenceIndicator": 0.65,
    "level": "medium",
    "summary": "Brief explanation of risk level"
  }},
  "greenwashing": {{
    "greenwashingRiskSignalsDetected": true,
    "vagueTerms": ["sustainable", "eco-friendly"],
    "claims": [
      {{
        "claim": "We are committed to sustainability",
        "issue": "Vague statement without specific metrics",
        "severity": "medium"
      }}
    ]
  }},
  "csrdGaps": {{
    "esrs1": {{"compliant": false, "issues": ["Missing materiality assessment"]}},
    "esrs2": {{"compliant": true, "issues": []}},
    "e1": {{"compliant": false, "issues": ["Incomplete climate risk disclosure"]}},
    "e2": {{"compliant": true, "issues": []}},
    "e3": {{"compliant": true, "issues": []}},
    "e4": {{"compliant": true, "issues": []}},
    "e5": {{"compliant": true, "issues": []}},
    "s1": {{"compliant": true, "issues": []}},
    "s2": {{"compliant": true, "issues": []}},
    "s3": {{"compliant": true, "issues": []}},
    "s4": {{"compliant": true, "issues": []}},
    "g1": {{"compliant": true, "issues": []}}
  }},
  "remediationPlan": [
    {{
      "issue": "Missing materiality assessment",
      "rationale": "ESRS 1 requires a comprehensive double materiality assessment. The report does not include one.",
      "currentText": "We are committed to sustainable development across our operations.",
      "suggestedText": "We have conducted a double materiality assessment identifying climate change, water use, and workforce safety as material topics. Our assessment methodology follows ESRS 1 guidelines, considering both impact materiality and financial materiality.",
      "priority": "high",
      "esrsStandard": "ESRS 1"
    }}
  ],
  "evidenceLocker": {{
    "newsArticles": [],
    "wikipedia": {{}},
    "carbonBenchmark": {{}}
  }}
}}

Remember: Calculate confidenceIndicator dynamically based on the actual content you analyze. Different PDFs should produce different scores."""
        
        response_text = ""
        try:
            logger.info("Sending request to Gemini API...")
            response = self.model.generate_content(prompt)
            
            if not response:
                logger.error("Gemini API returned empty response")
                return self._get_fallback_analysis(company_name, turnover)
            
            # Handle different response formats
            if hasattr(response, 'text'):
                response_text = response.text.strip()
            elif hasattr(response, 'candidates') and len(response.candidates) > 0:
                candidate = response.candidates[0]
                if hasattr(candidate, 'content') and hasattr(candidate.content, 'parts'):
                    response_text = ''.join([part.text for part in candidate.content.parts if hasattr(part, 'text')]).strip()
                elif hasattr(candidate, 'text'):
                    response_text = candidate.text.strip()
            else:
                logger.error(f"Unexpected response format from Gemini: {type(response)}")
                return self._get_fallback_analysis(company_name, turnover)
            
            if not response_text:
                logger.error("Gemini API returned empty text")
                return self._get_fallback_analysis(company_name, turnover)
            
            logger.info(f"Received response from Gemini (length: {len(response_text)})")
            
            # Clean JSON formatting from LLM response
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                parts = response_text.split("```")
                if len(parts) > 1:
                    response_text = parts[1].split("```")[0] if len(parts) > 2 else parts[1]
            
            # Remove any leading/trailing whitespace and parse
            response_text = response_text.strip()
            
            # Try to find JSON object if it's embedded in text
            if '{' in response_text and '}' in response_text:
                start_idx = response_text.find('{')
                end_idx = response_text.rfind('}') + 1
                if end_idx > start_idx:
                    response_text = response_text[start_idx:end_idx]
            
            result = json.loads(response_text)
            
            # Validate and ensure confidenceIndicator is a number
            if 'regulatoryExposureIndicator' in result:
                if 'confidenceIndicator' not in result['regulatoryExposureIndicator']:
                    # Calculate from level if missing
                    level = result['regulatoryExposureIndicator'].get('level', 'medium')
                    if level == 'high':
                        result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.75
                    elif level == 'low':
                        result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.25
                    else:
                        result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.5
                else:
                    # Ensure it's between 0 and 1
                    try:
                        ci = float(result['regulatoryExposureIndicator']['confidenceIndicator'])
                        result['regulatoryExposureIndicator']['confidenceIndicator'] = max(0.0, min(1.0, ci))
                    except (ValueError, TypeError):
                        level = result['regulatoryExposureIndicator'].get('level', 'medium')
                        if level == 'high':
                            result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.75
                        elif level == 'low':
                            result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.25
                        else:
                            result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.5
            
            # Add external data to evidenceLocker
            if 'evidenceLocker' not in result:
                result['evidenceLocker'] = {}
            
            result['evidenceLocker'] = {
                "newsArticles": external_data.get('news_articles', []),
                "wikipedia": external_data.get('wikipedia', {}),
                "carbonBenchmark": external_data.get('carbon_benchmark', {})
            }
            
            logger.info(f"Analysis completed. Confidence: {result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 'N/A')}")
            return result
            
        except json.JSONDecodeError as je:
            logger.error(f"Gemini returned invalid JSON: {je}")
            logger.error(f"Response text (first 500 chars): {response_text[:500] if response_text else 'No response text'}...")
            return self._get_fallback_analysis(company_name, turnover)
        except AttributeError as ae:
            logger.error(f"Gemini response missing expected attributes: {ae}")
            return self._get_fallback_analysis(company_name, turnover)
        except Exception as e:
            logger.error(f"Gemini Analysis Error: {e}", exc_info=True)
            logger.error(f"Response text (first 200 chars): {response_text[:200] if response_text else 'No response text'}...")
            return self._get_fallback_analysis(company_name, turnover)

    def _get_fallback_analysis(self, company_name: str, turnover: float) -> Dict[str, Any]:
        # Fallback structure when analysis fails
        return {
            "regulatoryExposureIndicator": {
                "confidenceIndicator": 0.5,
                "level": "medium",
                "summary": "Analysis failed - using default values. Check logs for errors."
            },
            "greenwashing": {
                "greenwashingRiskSignalsDetected": False,
                "vagueTerms": [],
                "claims": []
            },
            "csrdGaps": {},
            "remediationPlan": [],
            "evidenceLocker": {},
            "error": "Analysis failed, check logs."
        }

    def run_audit(self, company_name: str, industry: str, turnover: float, pdf_text: str) -> Dict[str, Any]:
        try:
            logger.info(f"Starting audit for {company_name} in {industry}...")
            
            if not pdf_text or len(pdf_text.strip()) < 50:
                logger.error("PDF text is too short or empty")
                return {
                    "companyName": company_name,
                    "industry": industry,
                    "turnover": turnover,
                    "error": "PDF text extraction failed or document is too short",
                    **self._get_fallback_analysis(company_name, turnover)
                }
            
            # Collect external data
            logger.info("Fetching external data...")
            try:
                external_data = {
                    "news_articles": self.fetch_news_articles(company_name),
                    "wikipedia": self.fetch_wikipedia_info(company_name),
                    "carbon_benchmark": self.fetch_carbon_benchmark(industry)
                }
                logger.info("External data collected successfully")
            except Exception as e:
                logger.warning(f"Error fetching external data: {e}. Continuing with empty data.")
                external_data = {
                    "news_articles": [],
                    "wikipedia": {},
                    "carbon_benchmark": {}
                }
            
            # Run AI analysis
            if not self.model:
                logger.error("Model not initialized. Cannot run analysis.")
                analysis_result = self._get_fallback_analysis(company_name, turnover)
            else:
                logger.info(f"Running AI analysis with Gemini (model: {self.model._model_name if hasattr(self.model, '_model_name') else 'unknown'})...")
                try:
                    analysis_result = self.analyze_with_gemini(
                        company_name=company_name,
                        industry=industry,
                        turnover=turnover,
                        pdf_text=pdf_text,
                        external_data=external_data
                    )
                except Exception as e:
                    logger.error(f"Error in AI analysis: {e}", exc_info=True)
                    analysis_result = self._get_fallback_analysis(company_name, turnover)
            
            # Combine results
            audit_result = {
                "companyName": company_name,
                "industry": industry,
                "turnover": turnover,
                "auditDate": datetime.now(timezone.utc).isoformat(),
                **analysis_result
            }
            
            # Ensure all required fields exist with defaults
            if 'regulatoryExposureIndicator' not in audit_result:
                logger.warning("regulatoryExposureIndicator missing, adding default")
                audit_result['regulatoryExposureIndicator'] = {
                    "confidenceIndicator": 0.5,
                    "level": "medium",
                    "summary": "Analysis completed with default values"
                }
            
            # Ensure greenwashing field exists
            if 'greenwashing' not in audit_result:
                logger.warning("greenwashing missing, adding default")
                audit_result['greenwashing'] = {
                    "greenwashingRiskSignalsDetected": False,
                    "vagueTerms": [],
                    "claims": []
                }
            
            # Ensure csrdGaps field exists
            if 'csrdGaps' not in audit_result:
                logger.warning("csrdGaps missing, adding default")
                audit_result['csrdGaps'] = {}
            
            # Ensure remediationPlan field exists
            if 'remediationPlan' not in audit_result:
                logger.warning("remediationPlan missing, adding default")
                audit_result['remediationPlan'] = []
            
            # Ensure evidenceLocker field exists
            if 'evidenceLocker' not in audit_result:
                logger.warning("evidenceLocker missing, adding default")
                audit_result['evidenceLocker'] = {
                    "newsArticles": [],
                    "wikipedia": {},
                    "carbonBenchmark": {}
                }
            
            # Validate confidenceIndicator is a number
            if 'regulatoryExposureIndicator' in audit_result:
                ci = audit_result['regulatoryExposureIndicator'].get('confidenceIndicator')
                if not isinstance(ci, (int, float)):
                    logger.warning(f"confidenceIndicator is not a number: {ci}, setting to 0.5")
                    audit_result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.5
                else:
                    # Ensure it's between 0 and 1
                    audit_result['regulatoryExposureIndicator']['confidenceIndicator'] = max(0.0, min(1.0, float(ci)))
            
            logger.info(f"Audit completed for {company_name}. Risk level: {audit_result.get('regulatoryExposureIndicator', {}).get('level', 'unknown')}, Confidence: {audit_result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 'N/A')}")
            logger.info(f"Audit result keys: {list(audit_result.keys())}")
            return audit_result
            
        except Exception as e:
            logger.error(f"Critical error in run_audit: {e}", exc_info=True)
            return {
                "companyName": company_name,
                "industry": industry,
                "turnover": turnover,
                "auditDate": datetime.now(timezone.utc).isoformat(),
                "error": f"Critical error during audit: {str(e)}",
                **self._get_fallback_analysis(company_name, turnover)
            }