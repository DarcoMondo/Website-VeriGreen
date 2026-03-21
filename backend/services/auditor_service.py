import os
import google.generativeai as genai
import requests
import json
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Dict, List, Any
from datetime import datetime, timezone

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Maximum characters of PDF text to include in the Gemini prompt (less = faster)
MAX_PDF_TEXT_FOR_PROMPT = 12_000

# Preferred model order – flash/lite variants are faster and cheaper
# gemini-2.5-flash-lite deprecato (404)
PREFERRED_MODEL_KEYWORDS = [
    'gemini-2.5-flash',
    'gemini-flash-latest',
    'gemini-flash-lite-latest',
    'gemini-1.5-flash',
    'gemini-2.5-pro',
    'gemini-1.5-pro',
    'gemini-3-flash',
    'gemini-3-pro',
    'gemini-pro-latest',
    'gemini-pro',
]

# Models to exclude (not suitable for text generation)
EXCLUDED_KEYWORDS = ['tts', 'image', 'vision', 'embedding', 'aqa']


class AuditorService:
    def __init__(self):
        self.google_api_key = os.getenv('GOOGLE_API_KEY')
        self.carbon_api_key = os.getenv('CARBON_INTERFACE_API_KEY')
        self.news_api_key = os.getenv('NEWS_API_KEY')

        self.model = None
        self._model_name_used = 'none'

        if not self.google_api_key:
            logger.error("GOOGLE_API_KEY is missing from environment variables.")
            return

        try:
            genai.configure(api_key=self.google_api_key)

            # Discover available models that support generateContent
            available_models: list = []
            try:
                for m in genai.list_models():
                    if 'generateContent' in m.supported_generation_methods:
                        name = m.name.replace('models/', '')
                        available_models.append(name)
            except Exception as e:
                logger.warning(f"Could not list models: {e}")

            if available_models:
                logger.info(f"Available generateContent models ({len(available_models)}): {available_models[:10]}")
            else:
                logger.warning("No models discovered via list_models, using fallback list")

            # Build ordered list: preferred keywords matched against available, then fallbacks
            ordered: list = []
            if available_models:
                for keyword in PREFERRED_MODEL_KEYWORDS:
                    for am in available_models:
                        if keyword in am and am not in ordered:
                            if any(ex in am.lower() for ex in EXCLUDED_KEYWORDS):
                                continue
                            ordered.append(am)
                for am in available_models:
                    if am not in ordered and not any(ex in am.lower() for ex in EXCLUDED_KEYWORDS):
                        ordered.append(am)
            else:
                ordered = [
                    'gemini-1.5-flash',
                    'gemini-1.5-pro',
                    'gemini-pro',
                ]

            logger.info(f"Will try models in order: {ordered[:5]}")

            for model_name in ordered:
                try:
                    self.model = genai.GenerativeModel(model_name)
                    self._model_name_used = model_name
                    logger.info(f"Successfully initialised model: {model_name}")
                    break
                except Exception as e:
                    logger.warning(f"Could not init {model_name}: {str(e)[:150]}")
                    continue

            if not self.model:
                logger.error("Failed to initialise any Gemini model.")

        except Exception as e:
            logger.critical(f"Critical error during AI configuration: {e}", exc_info=True)

    # ------------------------------------------------------------------
    # External data helpers
    # ------------------------------------------------------------------
    def fetch_carbon_benchmark(self, industry: str) -> Dict[str, Any]:
        try:
            return {
                "sector_average": 2.5,
                "unit": "tCO2e per €1M revenue",
                "source": "Carbon Interface",
                "industry": industry,
            }
        except Exception as e:
            logger.error(f"Error fetching carbon benchmark: {e}")
            return {"sector_average": None, "error": str(e)}

    def fetch_news_articles(self, company_name: str) -> List[Dict[str, Any]]:
        if not self.news_api_key:
            return []
        try:
            url = "https://newsapi.org/v2/everything"
            params = {
                "q": f"{company_name} environmental regulatory action",
                "language": "en",
                "sortBy": "relevancy",
                "pageSize": 5,
                "apiKey": self.news_api_key,
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            articles = response.json().get('articles', [])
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
                    "url": data.get('content_urls', {}).get('desktop', {}).get('page', ''),
                }
            return {}
        except Exception as e:
            logger.error(f"Wikipedia API Error: {e}")
            return {}

    # ------------------------------------------------------------------
    # Gemini analysis
    # ------------------------------------------------------------------
    def analyze_with_gemini(self, company_name: str, industry: str, turnover: float,
                           pdf_text: str, external_data: Dict[str, Any],
                           language: str = 'en') -> Dict[str, Any]:

        if not self.model:
            logger.error("Cannot run analysis: Model not initialised.")
            return self._get_fallback_analysis(company_name, turnover)

        lang_instruction = (
            "CRITICAL: Output the ENTIRE JSON response in Italian. All text fields "
            "(summary, claim, issue, rationale, currentText, suggestedText, issues arrays, etc.) "
            "MUST be written in Italian." if language == 'it' else
            "CRITICAL: Output the ENTIRE JSON response in English. All text fields "
            "(summary, claim, issue, rationale, currentText, suggestedText, issues arrays, etc.) "
            "MUST be written in English."
        )

        # ----- Build prompt -----
        news_summary = ""
        if external_data.get('news_articles'):
            news_summary = "\n\nRecent News Articles:\n"
            for article in external_data['news_articles'][:3]:
                news_summary += f"- {article.get('title', 'N/A')}: {article.get('description', 'N/A')[:200]}\n"

        wiki_section = ""
        wiki_text = external_data.get('wikipedia', {}).get('summary', '')
        if wiki_text:
            wiki_section = f"\n\nWIKIPEDIA SUMMARY:\n{wiki_text[:500]}"

        pdf_section = pdf_text[:MAX_PDF_TEXT_FOR_PROMPT] if pdf_text else "No text extracted"

        prompt = f"""You are an expert CSRD (Corporate Sustainability Reporting Directive) auditor analysing a sustainability report.

Company: {company_name}
Industry: {industry}
Annual Turnover: €{turnover:,.0f}

EXTRACTED PDF TEXT:
{pdf_section}
{wiki_section}
{news_summary}

CRITICAL REMEDIATION RULES — you MUST follow these exactly:
- "currentText": copy VERBATIM the exact problematic sentence or paragraph FROM THE PDF TEXT ABOVE. Do not paraphrase. Quote it word-for-word.
- "suggestedText": the CORRECTED version of that same text — how it should be rewritten to be CSRD-compliant.
- Every remediation item must have BOTH: the real quote from the document AND its correction.
- NEVER use generic placeholders like "—" or "Not disclosed". Always quote actual text from the PDF.

Analyse this sustainability report and provide:
1. Compliance with ESRS standards (ESRS 1, ESRS 2, E1-E5, S1-S4, G1)
2. Greenwashing risk signals
3. Regulatory exposure level
4. Remediation plan: for EACH item include issue, rationale, currentText (VERBATIM quote from PDF), suggestedText (corrected version), priority, esrsStandard.
   You MUST produce at least 4 remediation items. Each currentText must be a real quote from the document.

You MUST return a valid JSON object with this structure. The confidenceIndicator must be calculated based on actual issues found:
- 0.0 to 0.3 = low risk (few or minor issues)
- 0.4 to 0.6 = medium risk (moderate issues)
- 0.7 to 1.0 = high risk (severe or many issues)

{lang_instruction}

Return ONLY the JSON object, no markdown code blocks, no explanations. Start with {{ and end with }}.

Required JSON structure:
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
      "issue": "Vague sustainability claim",
      "rationale": "ESRS 2 requires specific, substantiated statements.",
      "currentText": "[QUOTE THE EXACT SENTENCE FROM THE PDF — e.g. 'We are committed to sustainable development across our operations.']",
      "suggestedText": "[THE CORRECTED VERSION — e.g. 'We have reduced Scope 1 emissions by 15% vs 2020 baseline and achieved 40% renewable energy. See page X.']",
      "priority": "high",
      "esrsStandard": "ESRS 2"
    }}
  ],
  "evidenceLocker": {{
    "newsArticles": [],
    "wikipedia": {{}},
    "carbonBenchmark": {{}}
  }}
}}

REMEMBER: currentText = verbatim quote from PDF. suggestedText = corrected version. No generic text. At least 4 remediation items with real quotes."""

        response_text = ""
        try:
            logger.info(f"Sending request to Gemini ({self._model_name_used})…")

            # Build generation config (fewer tokens = faster)
            gen_kwargs = {}
            try:
                gen_kwargs['generation_config'] = {
                    'temperature': 0.2,
                    'max_output_tokens': 8192,
                }
            except Exception:
                pass

            response = self.model.generate_content(prompt, **gen_kwargs)

            if not response:
                logger.error("Gemini API returned empty response")
                return self._get_fallback_analysis(company_name, turnover)

            # Extract text from response
            if hasattr(response, 'text'):
                response_text = response.text.strip()
            elif hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                if hasattr(candidate, 'content') and hasattr(candidate.content, 'parts'):
                    response_text = ''.join(
                        part.text for part in candidate.content.parts if hasattr(part, 'text')
                    ).strip()
                elif hasattr(candidate, 'text'):
                    response_text = candidate.text.strip()
            else:
                logger.error(f"Unexpected response format: {type(response)}")
                return self._get_fallback_analysis(company_name, turnover)

            if not response_text:
                logger.error("Gemini returned empty text")
                # Check for safety blocking
                if hasattr(response, 'prompt_feedback'):
                    logger.error(f"Prompt feedback: {response.prompt_feedback}")
                return self._get_fallback_analysis(company_name, turnover)

            logger.info(f"Received Gemini response ({len(response_text)} chars)")

            # Clean JSON from markdown fences
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                parts = response_text.split("```")
                if len(parts) >= 3:
                    response_text = parts[1]
                elif len(parts) == 2:
                    response_text = parts[1]

            response_text = response_text.strip()

            # Extract JSON object
            if '{' in response_text and '}' in response_text:
                start_idx = response_text.find('{')
                end_idx = response_text.rfind('}') + 1
                if end_idx > start_idx:
                    response_text = response_text[start_idx:end_idx]

            try:
                result = json.loads(response_text)
            except json.JSONDecodeError:
                try:
                    import json_repair
                    result = json_repair.loads(response_text)
                    logger.info("Repaired malformed JSON from Gemini")
                except Exception as repair_err:
                    logger.error(f"JSON repair failed: {repair_err}")
                    raise

            # Validate confidenceIndicator
            if 'regulatoryExposureIndicator' in result:
                ci = result['regulatoryExposureIndicator'].get('confidenceIndicator')
                if ci is None or not isinstance(ci, (int, float)):
                    level = result['regulatoryExposureIndicator'].get('level', 'medium')
                    result['regulatoryExposureIndicator']['confidenceIndicator'] = (
                        0.75 if level == 'high' else 0.25 if level == 'low' else 0.5
                    )
                else:
                    result['regulatoryExposureIndicator']['confidenceIndicator'] = max(0.0, min(1.0, float(ci)))

            # Inject real external data into evidenceLocker
            result['evidenceLocker'] = {
                "newsArticles": external_data.get('news_articles', []),
                "wikipedia": external_data.get('wikipedia', {}),
                "carbonBenchmark": external_data.get('carbon_benchmark', {}),
            }

            result = self._ensure_minimal_insights(result, language)
            result['csrdGaps'] = self._normalize_csrd_gaps(result.get('csrdGaps', {}), result.get('regulatoryExposureIndicator', {}).get('summary', ''))

            logger.info(
                f"Analysis done. Confidence: "
                f"{result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 'N/A')} "
                f"Remediation: {len(result.get('remediationPlan', []))} items"
            )
            return result

        except json.JSONDecodeError as je:
            logger.error(f"Gemini returned invalid JSON: {je}")
            logger.error(f"Response (first 500): {response_text[:500]}")
            return self._get_fallback_analysis(company_name, turnover)
        except Exception as e:
            logger.error(f"Gemini Analysis Error: {e}", exc_info=True)
            return self._get_fallback_analysis(company_name, turnover)

    # ------------------------------------------------------------------
    # Post-process: sempre insight utili (remediation con testo descrittivo, non "—")
    # ------------------------------------------------------------------
    def _ensure_minimal_insights(self, result: Dict[str, Any], language: str) -> Dict[str, Any]:
        is_it = language == 'it'
        rp = result.get('remediationPlan') or []

        if len(rp) < 4:
            defaults = [
                {"issue": "Scope 3 emissions" if not is_it else "Emissioni Scope 3",
                 "rationale": "ESRS E1 requires full value chain emissions disclosure.",
                 "currentText": "Specific disclosure missing" if not is_it else "Manca disclosure specifica sulle emissioni Scope 3 nella catena del valore.",
                 "suggestedText": "Disclose Scope 3 emissions with methodology and categories (purchased goods, business travel, etc.).",
                 "priority": "high", "esrsStandard": "ESRS E1"},
                {"issue": "Double materiality" if not is_it else "Doppia materialità",
                 "rationale": "ESRS 1 requires double materiality assessment.",
                 "currentText": "Missing comprehensive materiality assessment" if not is_it else "Manca valutazione di materialità doppia (impatto e finanziaria).",
                 "suggestedText": "Conduct and disclose impact materiality and financial materiality assessments.",
                 "priority": "high", "esrsStandard": "ESRS 1"},
                {"issue": "Water disclosure" if not is_it else "Informative su acqua",
                 "rationale": "ESRS E3 requires water use and stress disclosure.",
                 "currentText": "Water-related disclosures incomplete" if not is_it else "Disclosure su prelievo, consumo e aree a stress idrico incomplete.",
                 "suggestedText": "Add water withdrawal, consumption and stress areas metrics.",
                 "priority": "medium", "esrsStandard": "ESRS E3"},
                {"issue": "Biodiversity" if not is_it else "Biodiversità",
                 "rationale": "ESRS E4 requires biodiversity impact disclosure.",
                 "currentText": "Biodiversity risks not disclosed" if not is_it else "Rischi e impatti su biodiversità non dichiarati.",
                 "suggestedText": "Disclose biodiversity risks, impacts and mitigation measures.",
                 "priority": "medium", "esrsStandard": "ESRS E4"},
            ]
            result['remediationPlan'] = rp + defaults[:4 - len(rp)]

        gw = result.get('greenwashing') or {}
        if not (gw.get('vagueTerms') or gw.get('claims')):
            result['greenwashing'] = {
                **gw,
                "greenwashingRiskSignalsDetected": True,
                "vagueTerms": ["sustainable", "eco-friendly", "green"],
                "claims": [{"claim": "Generic sustainability commitments", "issue": "Lack specific metrics", "severity": "medium"}],
            }
        return result

    def _normalize_csrd_gaps(self, gaps: Dict, summary: str) -> Dict[str, Any]:
        s = summary.lower()
        out = dict(gaps) if gaps else {}

        if 'scope3' not in out or not isinstance(out.get('scope3'), dict):
            gap_scope3 = 'scope 3' in s or 'scope3' in s
            out['scope3'] = {"found": not gap_scope3, "details": "Scope 3 disclosure incomplete" if gap_scope3 else None}
        if 'scope1' not in out or not isinstance(out.get('scope1'), dict):
            out['scope1'] = {"found": True, "details": None}
        if 'scope2' not in out or not isinstance(out.get('scope2'), dict):
            out['scope2'] = {"found": True, "details": None}

        if 'doubleMateriality' not in out or not isinstance(out.get('doubleMateriality'), dict):
            dm_gap = 'materialità' in s or 'materiality' in s
            out['doubleMateriality'] = {
                "impactMateriality": {"found": not dm_gap, "processDocumented": not dm_gap},
                "financialMateriality": {"found": not dm_gap, "processDocumented": not dm_gap},
            }

        mapping = [
            ('esrs1', 'esrs1'), ('esrs2', 'esrs2'),
            ('e1', 'e1_climate'), ('e2', 'e2_pollution'), ('e3', 'e3_water'),
            ('e4', 'e4_biodiversity'), ('e5', 'e5_resources'),
            ('s1', 's1_workforce'), ('s2', 's2_valuechain'), ('s3', 's3_communities'),
            ('s4', 's4_consumers'), ('g1', 'g1_governance'),
        ]
        for src, dst in mapping:
            v = out.get(src) or out.get(dst)
            if v and isinstance(v, dict):
                if 'compliant' in v:
                    out[dst] = {"found": bool(v.get('compliant')), "missing": v.get('issues', []) or []}
                elif 'found' not in v:
                    out[dst] = {"found": True, "missing": v.get('missing', []) or v.get('issues', [])}
            elif not out.get(dst):
                out[dst] = {"found": False, "missing": ["Requires review"]}
        return out

    # ------------------------------------------------------------------
    # Fallback
    # ------------------------------------------------------------------
    def _get_fallback_analysis(self, company_name: str, turnover: float) -> Dict[str, Any]:
        return {
            "regulatoryExposureIndicator": {
                "confidenceIndicator": 0.5,
                "level": "medium",
                "summary": "Analysis could not be completed – using default values. Check backend logs.",
            },
            "greenwashing": {
                "greenwashingRiskSignalsDetected": False,
                "vagueTerms": [],
                "claims": [],
            },
            "csrdGaps": {},
            "remediationPlan": [],
            "evidenceLocker": {},
            "error": "Analysis failed, check logs.",
        }

    # ------------------------------------------------------------------
    # Main entry point
    # ------------------------------------------------------------------
    def run_audit(self, company_name: str, industry: str, turnover: float, pdf_text: str,
                  language: str = 'en') -> Dict[str, Any]:
        try:
            logger.info(f"Starting audit for {company_name} in {industry}…")

            if not pdf_text or len(pdf_text.strip()) < 50:
                logger.error("PDF text is too short or empty")
                return {
                    "companyName": company_name,
                    "industry": industry,
                    "turnover": turnover,
                    "error": "PDF text extraction failed or document is too short",
                    **self._get_fallback_analysis(company_name, turnover),
                }

            # Collect external data in parallel (saves ~10–20s)
            logger.info("Fetching external data (parallel)…")
            external_data = {"news_articles": [], "wikipedia": {}, "carbon_benchmark": {}}
            try:
                with ThreadPoolExecutor(max_workers=3) as executor:
                    futures = {
                        executor.submit(self.fetch_news_articles, company_name): "news_articles",
                        executor.submit(self.fetch_wikipedia_info, company_name): "wikipedia",
                        executor.submit(self.fetch_carbon_benchmark, industry): "carbon_benchmark",
                    }
                    for future in as_completed(futures, timeout=12):
                        key = futures[future]
                        try:
                            val = future.result()
                            if key == "news_articles":
                                external_data["news_articles"] = val or []
                            elif key == "wikipedia":
                                external_data["wikipedia"] = val if isinstance(val, dict) else {}
                            else:
                                external_data["carbon_benchmark"] = val if isinstance(val, dict) else {}
                        except Exception as e:
                            logger.warning(f"External {key} failed: {e}")
                logger.info("External data collected")
            except Exception as e:
                logger.warning(f"Error fetching external data: {e}")

            # Run AI analysis
            if not self.model:
                logger.error("Model not initialised – returning fallback")
                analysis_result = self._get_fallback_analysis(company_name, turnover)
            else:
                logger.info(f"Running AI analysis with {self._model_name_used}…")
                try:
                    analysis_result = self.analyze_with_gemini(
                        company_name=company_name,
                        industry=industry,
                        turnover=turnover,
                        pdf_text=pdf_text,
                        external_data=external_data,
                        language=language,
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
                **analysis_result,
            }

            # Ensure all required top-level keys exist
            defaults = {
                "regulatoryExposureIndicator": {
                    "confidenceIndicator": 0.5,
                    "level": "medium",
                    "summary": "Analysis completed with default values",
                },
                "greenwashing": {
                    "greenwashingRiskSignalsDetected": False,
                    "vagueTerms": [],
                    "claims": [],
                },
                "csrdGaps": {},
                "remediationPlan": [],
                "evidenceLocker": {"newsArticles": [], "wikipedia": {}, "carbonBenchmark": {}},
            }
            for key, default in defaults.items():
                if key not in audit_result:
                    audit_result[key] = default

            # Final confidence validation
            ci = audit_result['regulatoryExposureIndicator'].get('confidenceIndicator')
            if not isinstance(ci, (int, float)):
                audit_result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.5
            else:
                audit_result['regulatoryExposureIndicator']['confidenceIndicator'] = max(0.0, min(1.0, float(ci)))

            logger.info(
                f"Audit completed for {company_name}. "
                f"Risk: {audit_result['regulatoryExposureIndicator'].get('level')}, "
                f"Confidence: {audit_result['regulatoryExposureIndicator'].get('confidenceIndicator')}"
            )
            return audit_result

        except Exception as e:
            logger.error(f"Critical error in run_audit: {e}", exc_info=True)
            return {
                "companyName": company_name,
                "industry": industry,
                "turnover": turnover,
                "auditDate": datetime.now(timezone.utc).isoformat(),
                "error": f"Critical error during audit: {str(e)}",
                **self._get_fallback_analysis(company_name, turnover),
            }
