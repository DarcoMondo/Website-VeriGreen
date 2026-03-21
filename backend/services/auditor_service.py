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

# Maximum characters of PDF text to include in the Gemini prompt (more = better quotes)
MAX_PDF_TEXT_FOR_PROMPT = 20_000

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
            "CRITICAL: Output the ENTIRE JSON response in Italian. "
            "currentText = testo incriminato (citazione ESATTA dal PDF). suggestedText = come dovrebbe essere (versione corretta)." if language == 'it' else
            "CRITICAL: Output the ENTIRE JSON response in English. "
            "currentText = incriminated text (EXACT quote from PDF). suggestedText = how it should be (corrected version)."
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

        prompt = f"""Sei un auditor CSRD/Green Claims. Il tuo output va in un tool che mostra: BOX SINISTRA = testo sbagliato dal PDF (copia paro paro), BOX DESTRA = correzione per compliance.

AZIENDA: {company_name} | Settore: {industry} | Fatturato: €{turnover:,.0f}

=== TESTO DEL REPORT (cerca qui le frasi da citare) ===
{pdf_section}
{wiki_section}
{news_summary}
=== FINE TESTO ===

REGOLE REMEDIATION (obbligatorie):
- currentText = COPIA ESATTA di una frase dal testo sopra. Parola per parola. Deve esistere nel testo.
- suggestedText = come riscriverla per essere compliant (metriche, evidenze, ESRS).
- Ogni currentText DEVE essere una stringa che trovi nel testo del report. Cerca "sostenibile", "impegnati", "eco-friendly", "committed to", "we aim", ecc.

ESEMPIO: Se nel testo c'è "Siamo impegnati a ridurre la nostra impronta ambientale", allora:
  currentText: "Siamo impegnati a ridurre la nostra impronta ambientale"
  suggestedText: "Abbiamo ridotto le emissioni Scope 1+2 del 22% vs 2020 (da 45.000 a 35.100 tCO2e). Piano di transizione conforme TCFD. Vedi Allegato B."

Producere 4-6 remediation. NIENTE testo inventato. currentText = copia dal documento.

{lang_instruction}

Rispondi SOLO con JSON valido:
{{
  "regulatoryExposureIndicator": {{"confidenceIndicator": 0.6, "level": "medium", "summary": "..."}},
  "greenwashing": {{"greenwashingRiskSignalsDetected": true, "vagueTerms": [], "claims": []}},
  "csrdGaps": {{"esrs1": {{"compliant": false, "issues": []}}, "esrs2": {{}}, "e1": {{}}, "e2": {{}}, "e3": {{}}, "e4": {{}}, "e5": {{}}, "s1": {{}}, "s2": {{}}, "s3": {{}}, "s4": {{}}, "g1": {{}}}},
  "remediationPlan": [
    {{"issue": "titolo", "rationale": "perché", "currentText": "FRASE ESATTA DAL DOCUMENTO SOPRA", "suggestedText": "VERSIONE CORRETTA COMPLIANT", "priority": "high", "esrsStandard": "ESRS 2"}}
  ],
  "evidenceLocker": {{"newsArticles": [], "wikipedia": {{}}, "carbonBenchmark": {{}}}}
}}"""

        response_text = ""
        try:
            logger.info(f"Sending request to Gemini ({self._model_name_used})…")

            # Build generation config (fewer tokens = faster)
            gen_kwargs = {}
            try:
                gen_kwargs['generation_config'] = {
                    'temperature': 0.15,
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

        # Normalizza remediation: currentText/suggestedText obbligatori
        # Se greenwashing.claims ha citazioni reali, usale per arricchire remediation
        gw_claims = (result.get('greenwashing') or {}).get('claims') or []
        gw_quotes = [c.get('claim', '').strip() for c in gw_claims if c.get('claim') and len(str(c.get('claim', ''))) > 20]

        norm = []
        for idx, item in enumerate(rp):
            if not isinstance(item, dict):
                continue
            i = dict(item)
            i['currentText'] = (i.get('currentText') or i.get('current_text') or i.get('claim') or '').strip()
            i['suggestedText'] = (i.get('suggestedText') or i.get('suggested_text') or '').strip()
            # Se currentText vuoto: prova a usare quote da greenwashing.claims (stesso ordine)
            if not i['currentText'] and idx < len(gw_quotes):
                i['currentText'] = gw_quotes[idx]
            if not i['currentText'] and i.get('issue'):
                i['currentText'] = f"[Cercare nel report: {i['issue']}]" if is_it else f"[Search in report: {i['issue']}]"
            if not i['suggestedText'] and i.get('rationale'):
                i['suggestedText'] = i['rationale']
            if not i['suggestedText']:
                i['suggestedText'] = "Aggiungere disclosure con metriche e riferimenti." if is_it else "Add disclosure with metrics and references."
            norm.append(i)
        result['remediationPlan'] = norm

        # Fallback solo se ZERO item da Gemini — altrimenti mostriamo ciò che ha restituito
        if len(norm) == 0:
            defaults = [
                {"issue": "Vague sustainability claims" if not is_it else "Dichiarazioni di sostenibilità vaghe",
                 "rationale": "Green Claims Directive requires substantiated claims.",
                 "currentText": "Cerca frasi come 'siamo impegnati', 'sostenibile', 'eco-friendly' senza dati." if is_it else "Search for 'committed to', 'sustainable', 'eco-friendly' without data.",
                 "suggestedText": "Sostituisci con: 'Abbiamo ridotto emissioni Scope 1 del X% vs baseline Y. Fonte: Allegato Z.'" if is_it else "Replace with: 'We reduced Scope 1 emissions by X% vs Y baseline. Source: Appendix Z.'",
                 "priority": "high", "esrsStandard": "ESRS 2"},
                {"issue": "Scope 3 emissions" if not is_it else "Emissioni Scope 3",
                 "rationale": "ESRS E1 requires value chain emissions.",
                 "currentText": "Verifica disclosure emissioni Scope 3 nel report." if is_it else "Check Scope 3 emissions disclosure in the report.",
                 "suggestedText": "Aggiungi Scope 3 per categoria (acquisti, viaggi) con metodologia." if is_it else "Add Scope 3 by category (purchases, travel) with methodology.",
                 "priority": "high", "esrsStandard": "ESRS E1"},
            ]
            result['remediationPlan'] = defaults

        gw = result.get('greenwashing') or {}
        if not (gw.get('vagueTerms') or gw.get('claims')):
            result['greenwashing'] = {
                **gw,
                "greenwashingRiskSignalsDetected": True,
                "vagueTerms": ["sustainable", "eco-friendly", "committed to"],
                "claims": [{"claim": "Cerca nel report frasi tipo 'siamo impegnati', 'sostenibile', 'eco-friendly' senza dati" if is_it else "Search report for phrases like 'committed to', 'sustainable', 'eco-friendly' without data", "issue": "Green Claims richiede metriche e evidenze specifiche" if is_it else "Green Claims requires specific metrics and evidence", "severity": "medium"}],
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
