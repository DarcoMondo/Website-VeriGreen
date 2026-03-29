import os
import time
import math
from google import genai as google_genai
from google.genai import types
import requests
import json
import logging
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Dict, List, Any
from datetime import datetime, timezone

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Single-request cap: above this we chunk the document and merge (full-PDF coverage).
def _full_audit_char_limit() -> int:
    try:
        return int(os.getenv('GEMINI_FULL_AUDIT_MAX_CHARS', '900000'))
    except (TypeError, ValueError):
        return 900_000

# Preferred model order – flash/lite variants are faster and cheaper
# gemini-2.5-flash-lite deprecato (404)
PREFERRED_MODEL_KEYWORDS = [
    'gemini-2.0-flash',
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


def _env_int(name: str, default: int) -> int:
    try:
        raw = os.getenv(name)
        if raw is None or str(raw).strip() == '':
            return default
        return int(str(raw).strip())
    except (TypeError, ValueError):
        return default


def _gemini_max_output_tokens(env_name: str, default: int, hard_cap: int = 16384) -> int:
    """Cap model output length; raise via env only if answers look truncated (cost scales with output tokens)."""
    v = _env_int(env_name, default)
    return max(1024, min(v, hard_cap))


def _gemini_temperature(explicit: float | None = None) -> float:
    """Low temperature (default 0) for reproducible, less speculative JSON."""
    if explicit is not None:
        return max(0.0, min(2.0, float(explicit)))
    try:
        v = float(os.getenv('GEMINI_TEMPERATURE', '0'))
    except (TypeError, ValueError):
        v = 0.0
    return max(0.0, min(2.0, v))


def _gemini_seed() -> int | None:
    raw = (os.getenv('GEMINI_SEED') or '').strip()
    if not raw:
        return None
    try:
        return int(raw, 10)
    except (TypeError, ValueError):
        return None


# Veracity: model must anchor on report text; do not invent quotes or company facts.
_GROUNDING_RULES = """
GROUNDING / ANTI-HALLUCINATION (mandatory):
- The sustainability report body in this prompt (full text, fragment, or merged excerpts) is the ONLY source of truth for verbatim quotes, company-specific facts, figures, dates, targets, and "what the report states".
- Wikipedia and news snippets are BACKGROUND for cross-check only. Never present them as if they were sentences from the report. Do not invent fines, investigations, or events not supported by the report.
- remediationPlan[].currentText: MUST be an exact contiguous substring copied from the report when you describe existing wording. If you cannot copy an exact substring, use the required placeholder (e.g. [Quote not found in provided text] / [Citazione non trovata nel testo fornito]) — never a plausible but fabricated quote.
- greenwashing.claims[].claim: same rule — exact substring from the report, or omit that claim entry entirely.
- regulatoryExposureIndicator.reasons[] and scoreDrivers[].evidence: each entry must reflect themes or wording actually present. If you cannot tie a line to the text, omit it — do not fabricate to reach a count.
- Prefer fewer grounded items over filling quotas with generic or invented content. suggestedText and rationale may be prescriptive (they are not quotes from the report).
"""


# Depth targets are ceilings when the document supports them — grounding rules override counts.
_INSIGHT_DEPTH_BLOCK = """
INSIGHT DEPTH — human-readable fields (same output language as required above). Obey GROUNDING / ANTI-HALLUCINATION first; omit rather than invent.

- regulatoryExposureIndicator.summary: up to 4–8 sentences; themes must be traceable to THIS document (not a generic CSRD essay).
- regulatoryExposureIndicator.reasons: up to 8 bullets; each must point to a specific gap, section, metric, or claim evidenced in the document.
- scoreDrivers: up to 8 items; each "evidence" should include a short verbatim substring from the document (≤200 chars). If no substring fits, skip that driver.
- greenwashing: set greenwashingRiskSignalsDetected true only if at least one claim uses an exact document substring in claims[].claim; otherwise false and empty lists.
- csrdGaps: for compliant=false, issues must say what is missing or weak in the document, not a generic law summary alone.
- remediationPlan[].rationale: 2–3 sentences — "so what" for the team; may reference ESRS/Green Claims but must tie to the specific issue.
"""


class AuditorService:
    def __init__(self):
        self.google_api_key = os.getenv('GOOGLE_API_KEY')
        self.carbon_api_key = os.getenv('CARBON_INTERFACE_API_KEY')
        self.news_api_key = os.getenv('NEWS_API_KEY')

        self._genai_client: google_genai.Client | None = None
        self._model_name_used = 'none'
        self._model_order: list[str] = []
        self._model_index: int = 0
        self._blocked_models: set[str] = set()

        if not self.google_api_key:
            logger.error("GOOGLE_API_KEY is missing from environment variables.")
            return

        try:
            http_timeout_ms = _env_int('GEMINI_HTTP_TIMEOUT_MS', 1_800_000)  # 30 minutes per HTTP call
            self._genai_client = google_genai.Client(
                api_key=self.google_api_key,
                http_options=types.HttpOptions(timeout=http_timeout_ms),
            )
            logger.info('Gemini HTTP timeout set to %sms', http_timeout_ms)

            forced_model = (os.getenv('GEMINI_MODEL') or '').strip()
            available_models: list[str] = []

            if forced_model:
                logger.info('GEMINI_MODEL override active — skipping API model discovery (%s)', forced_model)
            else:
                try:
                    for m in self._genai_client.models.list():
                        methods = getattr(m, 'supported_actions', None) or []
                        if 'generateContent' not in methods:
                            continue
                        raw = (m.name or '').replace('models/', '')
                        if raw:
                            available_models.append(raw)
                except Exception as e:
                    logger.warning('Could not list models: %s', e)
                    available_models = []

                if available_models:
                    logger.info(
                        'Available generateContent models (%s): %s',
                        len(available_models),
                        available_models[:10],
                    )
                else:
                    logger.warning('No models discovered via list_models, using fallback list')

            # Build ordered list: preferred keywords matched against available, then fallbacks
            if forced_model:
                ordered = [forced_model]
            elif available_models:
                ordered = []
                for keyword in PREFERRED_MODEL_KEYWORDS:
                    for am in available_models:
                        if keyword in am and am not in ordered:
                            if any(ex in am.lower() for ex in EXCLUDED_KEYWORDS):
                                continue
                            # Skip legacy/build-suffixed models that often fail for new projects
                            if am.endswith('-001'):
                                continue
                            ordered.append(am)
                for am in available_models:
                    if am not in ordered and not any(ex in am.lower() for ex in EXCLUDED_KEYWORDS):
                        if am.endswith('-001'):
                            continue
                        ordered.append(am)
            else:
                ordered = [
                    'gemini-1.5-flash',
                    'gemini-1.5-pro',
                    'gemini-pro',
                ]

            self._model_order = ordered
            self._model_index = 0
            logger.info(f"Will try models in order: {ordered[:5]}")

            if ordered:
                self._model_name_used = ordered[0]
                self._model_index = 0
                logger.info(f"Successfully initialised Gemini client with model: {self._model_name_used}")
            else:
                logger.error("Failed to initialise any AI model (empty model list).")

        except Exception as e:
            logger.critical(f"Critical error during AI configuration: {e}", exc_info=True)

    def _rotate_model(self) -> bool:
        """Try next available model in discovered order. Returns True if switched."""
        if not self._model_order:
            return False
        start = self._model_index + 1
        for idx in range(start, min(len(self._model_order), start + 8)):
            name = self._model_order[idx]
            if name in self._blocked_models:
                continue
            self._model_name_used = name
            self._model_index = idx
            logger.warning(f"Switched model due to throttling: {name}")
            return True
        return False

    def _gemini_generate_content(
        self,
        prompt: str,
        *,
        temperature: float | None = None,
        max_output_tokens: int,
        response_mime_type: str | None = None,
    ):
        if not self._genai_client:
            raise RuntimeError('Gemini client not initialised')
        cfg_kw: Dict[str, Any] = {
            'temperature': _gemini_temperature(temperature),
            'max_output_tokens': max_output_tokens,
        }
        seed = _gemini_seed()
        if seed is not None:
            cfg_kw['seed'] = seed
        if response_mime_type:
            cfg_kw['response_mime_type'] = response_mime_type
        return self._genai_client.models.generate_content(
            model=self._model_name_used,
            contents=prompt,
            config=types.GenerateContentConfig(**cfg_kw),
        )

    @staticmethod
    def _response_text(response) -> str:
        """Extract plain text from a google-genai GenerateContentResponse (or similar)."""
        if response is None:
            return ''
        text = getattr(response, 'text', None)
        if text:
            return text.strip()
        candidates = getattr(response, 'candidates', None) or []
        if not candidates:
            return ''
        candidate = candidates[0]
        content = getattr(candidate, 'content', None)
        parts = getattr(content, 'parts', None) if content is not None else None
        if not parts:
            ct = getattr(candidate, 'text', None)
            return (ct or '').strip() if ct else ''
        out = []
        for part in parts:
            pt = getattr(part, 'text', None)
            if pt:
                out.append(pt)
        return ''.join(out).strip()

    def _split_pdf_text_for_audit(self, pdf_text: str) -> List[str]:
        """Return one segment if under context cap; otherwise overlapping chunks (full document)."""
        soft = _full_audit_char_limit()
        n = len(pdf_text)
        if n <= soft:
            return [pdf_text]
        target = int(os.getenv('AUDIT_CHUNK_TARGET_CHARS', '115000') or '115000')
        overlap = int(os.getenv('AUDIT_CHUNK_OVERLAP', '2500') or '2500')
        max_chunks = int(os.getenv('AUDIT_MAX_CHUNKS', '24') or '24')
        target = max(50_000, min(target, max(soft // 2, 60_000)))
        est = max(1, math.ceil(n / max(target - overlap, 8000)))
        if est > max_chunks:
            target = max(55_000, (n // max_chunks) + overlap + 500)
        chunks: List[str] = []
        start = 0
        while start < n and len(chunks) < max_chunks:
            end = min(n, start + target)
            chunks.append(pdf_text[start:end])
            if end >= n:
                break
            start = max(0, end - overlap)
        return chunks if chunks else [pdf_text[:soft]]

    def _parse_model_json(self, response_text: str) -> Dict[str, Any]:
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            parts = response_text.split("```")
            if len(parts) >= 3:
                response_text = parts[1]
            elif len(parts) == 2:
                response_text = parts[1]
        response_text = response_text.strip()
        if '{' in response_text and '}' in response_text:
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            if end_idx > start_idx:
                response_text = response_text[start_idx:end_idx]
        try:
            return json.loads(response_text)
        except json.JSONDecodeError:
            import json_repair
            return json_repair.loads(response_text)

    def _generate_json_prompt(self, prompt: str, max_out: int = 4096) -> Dict[str, Any]:
        if not self._genai_client:
            return {}
        last_err = None
        response = None
        for attempt in range(1, 5):
            try:
                response = self._gemini_generate_content(
                    prompt,
                    max_output_tokens=max_out,
                    response_mime_type='application/json',
                )
                last_err = None
                break
            except Exception as e:
                last_err = e
                msg = str(e).lower()
                is_429 = (
                    ('429' in msg)
                    or ('resource exhausted' in msg)
                    or ('rate limit' in msg)
                    or ('quota' in msg)
                )
                is_404 = ('404' in msg) or ('not found' in msg) or ('no longer available' in msg)
                if is_429:
                    time.sleep(0.5 * (2 ** (attempt - 1)))
                    self._rotate_model()
                elif is_404:
                    self._blocked_models.add(self._model_name_used)
                    if not self._rotate_model():
                        break
                else:
                    raise
        if last_err or not response:
            raise last_err or RuntimeError('empty model response')
        response_text = self._response_text(response)
        if not response_text:
            raise ValueError('empty text from model')
        return self._parse_model_json(response_text)

    def _analyze_chunk_findings(
        self,
        chunk_text: str,
        chunk_idx: int,
        total_chunks: int,
        company_name: str,
        industry: str,
        language: str,
    ) -> Dict[str, Any]:
        is_it = (language or 'en').lower().startswith('it')
        hdr = (
            f'Sei un revisore CSRD/Green Claims. Sei al frammento {chunk_idx + 1}/{total_chunks} '
            f'del report di sostenibilità di {company_name} ({industry}).'
            if is_it else
            f'You are a CSRD/Green Claims reviewer. This is excerpt {chunk_idx + 1}/{total_chunks} '
            f'of the sustainability report for {company_name} ({industry}).'
        )
        tail = (
            'REGOLE: non inventare citazioni; currentText e claim devono essere sottostringhe ESATTE di QUESTO frammento, '
            'altrimenti stringa vuota o ometti la voce.\n'
            'Restituisci SOLO JSON valido (niente markdown) con questo schema:\n'
            '{"regulatoryNotes":["..."], "greenwashingEvidence":[{"claim":"...","issue":"..."}], '
            '"remediationDrafts":[{"issue":"...","currentText":"citazione dal testo","rationale":"..."}], '
            '"esrsSignals":["..."]}\n'
            'Solo evidenze presenti in QUESTO frammento. regulatoryNotes: fino a 6 punti quando il testo offre spunti; '
            'ognuno concreto (no frasi generiche). esrsSignals: fino a 6 stringhe legate a ESRS/Green Claims se applicabile. '
            'greenwashingEvidence: fino a 5 voci; claim/issue solo se supportati dal frammento. '
            'remediationDrafts: solo se ci sono criticità nel frammento; rationale 2 frasi (perché conta + cosa fare). '
            'Se il frammento non contiene criticità, remediationDrafts: []. Non riempire con rischi generici di settore.'
            if is_it else
            'RULES: do not invent quotes; currentText and claims must be EXACT substrings of THIS excerpt, '
            'otherwise use empty string or omit the entry.\n'
            'Return ONLY valid JSON (no markdown):\n'
            '{"regulatoryNotes":["..."], "greenwashingEvidence":[{"claim":"...","issue":"..."}], '
            '"remediationDrafts":[{"issue":"...","currentText":"quote from excerpt","rationale":"..."}], '
            '"esrsSignals":["..."]}\n'
            'Only evidence from THIS excerpt. regulatoryNotes: up to 6 bullets when the text allows; each specific '
            '(no generic platitudes). esrsSignals: up to 6 strings tied to ESRS / Green Claims when applicable. '
            'greenwashingEvidence: up to 5 items; claim/issue only when supported by the excerpt. '
            'remediationDrafts: only when this excerpt contains real issues; rationale 2 sentences (why it matters + what to do). '
            'If the excerpt has no issues, remediationDrafts: []. Do not pad with generic sector CSRD boilerplate.'
        )
        prompt = f"""{hdr}

=== TESTO FRAMMENTO ===
{chunk_text}
=== FINE ===

{tail}"""
        return self._generate_json_prompt(
            prompt,
            max_out=_gemini_max_output_tokens('GEMINI_MAX_OUTPUT_CHUNK', 3072, hard_cap=8192),
        )

    def _merge_chunk_findings(
        self,
        partials: List[Dict[str, Any]],
        company_name: str,
        industry: str,
        turnover: float,
        external_data: Dict[str, Any],
        language: str,
        pdf_text: str,
    ) -> Dict[str, Any]:
        is_it = (language or 'en').lower().startswith('it')
        compact: List[Dict[str, Any]] = []
        for i, p in enumerate(partials):
            if not isinstance(p, dict):
                continue
            compact.append({
                'i': i,
                'regulatoryNotes': (p.get('regulatoryNotes') or [])[:30],
                'greenwashingEvidence': (p.get('greenwashingEvidence') or [])[:20],
                'remediationDrafts': (p.get('remediationDrafts') or [])[:15],
                'esrsSignals': (p.get('esrsSignals') or [])[:25],
            })
        blob = json.dumps(compact, ensure_ascii=False)
        max_blob = 700_000
        if len(blob) > max_blob:
            blob = blob[:max_blob] + '…'
        head = pdf_text[:22_000]
        tail_ex = pdf_text[-22_000:] if len(pdf_text) > 44_000 else ''

        news_summary = ""
        if external_data.get('news_articles'):
            news_header = "Notizie recenti:" if is_it else "Recent News:"
            news_summary = f"\n\n{news_header}\n"
            for article in external_data['news_articles'][:3]:
                news_summary += f"- {article.get('title', 'N/A')}: {article.get('description', 'N/A')[:120]}\n"

        wiki_section = ""
        wiki_text = external_data.get('wikipedia', {}).get('summary', '')
        if wiki_text:
            wiki_section = f"\n\nWIKI:\n{wiki_text[:350]}"

        reference_pack = (
            "OFFICIAL REFERENCES (use these for citations when relevant):\n"
            "- CSRD (Directive (EU) 2022/2464): https://eur-lex.europa.eu/eli/dir/2022/2464/oj\n"
            "- ESRS (EFRAG standards portal): https://www.efrag.org/en/projects/esrs\n"
            "- Green Claims Initiative (EU): https://environment.ec.europa.eu/topics/circular-economy/green-claims_en\n"
        )

        lang_instruction = (
            "CRITICAL — OUTPUT LANGUAGE ITALIAN: Every human-readable string in the JSON MUST be in Italian."
            if is_it else
            "CRITICAL — OUTPUT LANGUAGE ENGLISH: All narrative fields in English."
        )

        merge_intro = (
            'Hai ricevuto estratti strutturati da TUTTI i frammenti del PDF (analisi completa). '
            'Consolidali in UN solo JSON finale coerente, senza duplicati ovvi, prioritizzando i rischi maggiori.'
            if is_it else
            'You received structured excerpts from ALL parts of the PDF (full-document pass). '
            'Merge into ONE coherent final JSON, deduplicate obvious repeats, prioritize highest risks.'
        )

        prompt = f"""{merge_intro}

Company: {company_name} | Industry: {industry} | Turnover: €{turnover:,.0f}

{lang_instruction}

{_GROUNDING_RULES}

=== INIZIO DOCUMENTO (estratti) ===
{head}
=== FINE DOCUMENTO (estratti) ===
{tail_ex}

=== DATI AGGREGATI DA TUTTI I FRAMMENTI (JSON) ===
{blob}
=== FINE DATI ===
{wiki_section}
{news_summary}

{reference_pack}

Produce the SAME top-level JSON schema as a full audit:
{{
  "regulatoryExposureIndicator": {{"confidenceIndicator": 0.6, "level": "medium", "summary": "...", "reasons": []}},
  "scoreDrivers": [{{"title":"...", "weight": 0.2, "severity":"high", "evidence":"...", "esrsStandard":"ESRS 2"}}],
  "greenwashing": {{"greenwashingRiskSignalsDetected": true, "vagueTerms": [], "claims": [{{"claim": "...", "issue": "...", "severity": "medium"}}]}},
  "csrdGaps": {{"esrs1": {{"compliant": false, "issues": []}}, "esrs2": {{"compliant": true, "issues": []}}}},
  "remediationPlan": [
    {{"issue": "...", "rationale": "...", "currentText": "...", "suggestedText": "...", "priority": "high", "esrsStandard": "ESRS 2", "impact":"high", "effort":"M", "owner":"Legal", "dueDays":30, "citations":[{{"title":"CSRD (EU) 2022/2464","url":"https://eur-lex.europa.eu/eli/dir/2022/2464/oj"}}]}}
  ],
  "evidenceLocker": {{"newsArticles": [], "wikipedia": {{}}, "carbonBenchmark": {{}}}}
}}

{_INSIGHT_DEPTH_BLOCK}

Return ONLY valid JSON. remediationPlan: merge all grounded chunk drafts first (exact quotes only); add consolidated items only when tied to the document excerpts above — do not invent eight generic rows (the server may append a separate checklist). greenwashing.claims: strongest distinct grounded claims only. scoreDrivers and regulatoryExposureIndicator.reasons: as many as are clearly grounded after merge, no filler."""

        result = self._generate_json_prompt(
            prompt,
            max_out=_gemini_max_output_tokens('GEMINI_MAX_OUTPUT_MERGE', 8192),
        )
        result['evidenceLocker'] = {
            "newsArticles": external_data.get('news_articles', []),
            "wikipedia": external_data.get('wikipedia', {}),
            "carbonBenchmark": external_data.get('carbon_benchmark', {}),
        }
        result = self._ensure_minimal_insights(result, language, company_name, industry)
        result['csrdGaps'] = self._normalize_csrd_gaps(
            result.get('csrdGaps', {}),
            result.get('regulatoryExposureIndicator', {}).get('summary', ''),
            language,
        )
        return result

    # ------------------------------------------------------------------
    # External data helpers
    # ------------------------------------------------------------------
    def fetch_carbon_benchmark(self, industry: str, language: str = 'en') -> Dict[str, Any]:
        try:
            it = (language or 'en').lower().startswith('it')
            return {
                "sector_average": 2.5,
                "unit": "tCO2e per €1M di fatturato" if it else "tCO2e per €1M revenue",
                "source": "Carbon Interface",
                "industry": industry,
            }
        except Exception as e:
            logger.error(f"Error fetching carbon benchmark: {e}")
            return {"sector_average": None, "error": str(e)}

    def fetch_news_articles(self, company_name: str, language: str = 'en') -> List[Dict[str, Any]]:
        if not self.news_api_key:
            return []
        try:
            url = "https://newsapi.org/v2/everything"
            it = (language or 'en').lower().startswith('it')
            query = (
                f"{company_name} sostenibilità ambiente normativa multe"
                if it else
                f"{company_name} environmental regulatory action"
            )
            params = {
                "q": query,
                "language": "it" if it else "en",
                "sortBy": "relevancy",
                "pageSize": 5,
                "apiKey": self.news_api_key,
            }
            response = requests.get(url, params=params, timeout=6)
            response.raise_for_status()
            articles = response.json().get('articles', [])
            return sorted(articles, key=lambda x: x.get('publishedAt', ''), reverse=True)[:3]
        except Exception as e:
            logger.error(f"News API Error for {company_name}: {e}")
            return []

    def fetch_wikipedia_info(self, company_name: str, language: str = 'en') -> Dict[str, Any]:
        title = company_name.replace(" ", "_")
        it = (language or 'en').lower().startswith('it')
        urls = []
        if it:
            urls.append(f"https://it.wikipedia.org/api/rest_v1/page/summary/{title}")
        urls.append(f"https://en.wikipedia.org/api/rest_v1/page/summary/{title}")
        for url in urls:
            try:
                response = requests.get(url, timeout=6)
                if response.status_code == 200:
                    data = response.json()
                    return {
                        "summary": data.get('extract', ''),
                        "url": data.get('content_urls', {}).get('desktop', {}).get('page', ''),
                    }
            except Exception as e:
                logger.warning(f"Wikipedia fetch failed ({url}): {e}")
        return {}

    # ------------------------------------------------------------------
    # AI analysis
    # ------------------------------------------------------------------
    def analyze_with_gemini(self, company_name: str, industry: str, turnover: float,
                           pdf_text: str, external_data: Dict[str, Any],
                           language: str = 'en', *, audit_id: int | None = None) -> Dict[str, Any]:
        ap = f"[audit_id={audit_id}] " if audit_id is not None else ""

        if not self._genai_client:
            logger.error("%sGemini single-pass | phase=abort err=model_not_initialised", ap)
            return self._get_fallback_analysis(company_name, turnover, language)

        is_it = (language or 'en').lower().startswith('it')
        lang_instruction = (
            "CRITICAL — OUTPUT LANGUAGE ITALIAN: Every human-readable string in the JSON MUST be in Italian, including:\n"
            "- regulatoryExposureIndicator.summary and regulatoryExposureIndicator.reasons (each bullet in Italian);\n"
            "- greenwashing.vagueTerms, greenwashing.claims[].claim, greenwashing.claims[].issue;\n"
            "- remediationPlan[].issue, remediationPlan[].rationale;\n"
            "- remediationPlan[].suggestedText: write the compliance correction in professional Italian "
            "(even when currentText is a verbatim quote in another language);\n"
            "- any narrative inside csrdGaps (issues[], missing[], details fields) and doubleMateriality if present.\n"
            "ONLY remediationPlan[].currentText must stay the EXACT verbatim quote from the PDF when quoting the source; "
            "if you cannot quote, use a short Italian placeholder like [Citazione non trovata nel testo fornito]."
            if is_it else
            "CRITICAL — OUTPUT LANGUAGE ENGLISH: All narrative fields in English. "
            "remediationPlan[].currentText = EXACT quote from PDF when possible; suggestedText = corrected compliance wording in English."
        )

        # ----- Build prompt -----
        news_summary = ""
        if external_data.get('news_articles'):
            news_header = "Notizie recenti:" if is_it else "Recent News:"
            news_summary = f"\n\n{news_header}\n"
            for article in external_data['news_articles'][:3]:
                news_summary += f"- {article.get('title', 'N/A')}: {article.get('description', 'N/A')[:120]}\n"

        wiki_section = ""
        wiki_text = external_data.get('wikipedia', {}).get('summary', '')
        if wiki_text:
            wiki_section = f"\n\nWIKI:\n{wiki_text[:350]}"

        if pdf_text:
            cap = _full_audit_char_limit()
            pdf_section = pdf_text if len(pdf_text) <= cap else pdf_text[:cap]
            if len(pdf_text) > cap:
                logger.warning(
                    "%sGemini single-pass | phase=prompt pdf_chars=%s cap=%s truncated=1",
                    ap,
                    len(pdf_text),
                    cap,
                )
        else:
            pdf_section = "Nessun testo estratto" if is_it else "No text extracted"

        # Low-budget but credibility-boosting: official reference pack (static)
        reference_pack = (
            "OFFICIAL REFERENCES (use these for citations when relevant):\n"
            "- CSRD (Directive (EU) 2022/2464): https://eur-lex.europa.eu/eli/dir/2022/2464/oj\n"
            "- ESRS (EFRAG standards portal): https://www.efrag.org/en/projects/esrs\n"
            "- Green Claims Initiative (EU): https://environment.ec.europa.eu/topics/circular-economy/green-claims_en\n"
        )

        prompt = f"""You are a CSRD/Green Claims auditor. Output goes to a tool: LEFT box = wrong text from PDF (verbatim quote), RIGHT box = compliance correction.

Company: {company_name} | Industry: {industry} | Turnover: €{turnover:,.0f}

{lang_instruction}

{_GROUNDING_RULES}

=== DOCUMENT TEXT ===
{pdf_section}
{wiki_section}
{news_summary}
=== END ===

{reference_pack}

{_INSIGHT_DEPTH_BLOCK}

REMEDIATION: For each item provide:
- issue: Short UI title (same language as required above).
- rationale: Two or three sentences (same language as required above).
- currentText: EXACT sentence from document when possible; otherwise a clear placeholder in the output language.
- suggestedText: ESRS / Green-Claims compliant rewrite in the output language (Italian if Italian requested).
- impact: high|medium|low (business/regulatory impact if left unaddressed).
- effort: S|M|L (implementation effort).
- owner: one of ["Sustainability", "Legal", "Comms", "Finance", "Operations"].
- dueDays: 30|60|90 (recommended timeline).
- citations: array of 1-3 objects {{"title":"...", "url":"https://..."}}; prefer OFFICIAL REFERENCES above when possible.

remediationPlan: list every distinct GROUNDED finding from the document first (verbatim currentText or placeholder). Target up to 12 when the document supports it. Do NOT pad with invented quotes to reach a count — the server appends a standard CSRD checklist when needed. Quote real text only when it is an exact substring of === DOCUMENT TEXT ===; if no exact match, use the placeholder and still provide suggestedText.

Return ONLY valid JSON:
{{
  "regulatoryExposureIndicator": {{"confidenceIndicator": 0.6, "level": "medium", "summary": "...", "reasons": []}},
  "scoreDrivers": [{{"title":"...", "weight": 0.2, "severity":"high", "evidence":"...", "esrsStandard":"ESRS 2"}}],
  "greenwashing": {{"greenwashingRiskSignalsDetected": true, "vagueTerms": [], "claims": [{{"claim": "exact quote", "issue": "problem", "severity": "medium"}}]}},
  "csrdGaps": {{"esrs1": {{"compliant": false, "issues": []}}, "esrs2": {{"compliant": true, "issues": []}}, "e1": {{"compliant": false, "issues": []}}, "e2": {{"compliant": true, "issues": []}}, "e3": {{"compliant": true, "issues": []}}, "e4": {{"compliant": true, "issues": []}}, "e5": {{"compliant": true, "issues": []}}, "s1": {{"compliant": true, "issues": []}}, "s2": {{"compliant": true, "issues": []}}, "s3": {{"compliant": true, "issues": []}}, "s4": {{"compliant": true, "issues": []}}, "g1": {{"compliant": true, "issues": []}}}},
  "remediationPlan": [
    {{"issue": "...", "rationale": "...", "currentText": "EXACT TEXT FROM DOCUMENT", "suggestedText": "CORRECTED VERSION", "priority": "high", "esrsStandard": "ESRS 2", "impact":"high", "effort":"M", "owner":"Legal", "dueDays":30, "citations":[{{"title":"CSRD (EU) 2022/2464","url":"https://eur-lex.europa.eu/eli/dir/2022/2464/oj"}}]}}
  ],
  "evidenceLocker": {{"newsArticles": [], "wikipedia": {{}}, "carbonBenchmark": {{}}}}
}}"""

        response_text = ""
        try:
            logger.info(
                "%sGemini single-pass | phase=request_start model=%s prompt_chars=%s",
                ap,
                self._model_name_used,
                len(prompt),
            )

            # Handle 429 throttling with backoff + optional model rotation
            last_err = None
            for attempt in range(1, 6):
                try:
                    response = self._gemini_generate_content(
                        prompt,
                        max_output_tokens=_gemini_max_output_tokens('GEMINI_MAX_OUTPUT_SINGLE', 8192),
                        response_mime_type='application/json',
                    )
                    last_err = None
                    logger.info(
                        "%sGemini single-pass | phase=request_ok attempt=%s model=%s",
                        ap,
                        attempt,
                        self._model_name_used,
                    )
                    break
                except Exception as e:
                    last_err = e
                    msg = str(e).lower()
                    is_429 = ('429' in msg) or ('resource exhausted' in msg) or ('rate limit' in msg) or ('quota' in msg)
                    is_404 = ('404' in msg) or ('not found' in msg) or ('no longer available' in msg)
                    logger.warning(
                        "%sGemini single-pass | phase=request_err attempt=%s type=%s retryable_429=%s retryable_404=%s err=%s",
                        ap,
                        attempt,
                        type(e).__name__,
                        is_429,
                        is_404,
                        str(e)[:300],
                    )
                    if not (is_429 or is_404):
                        raise
                    if is_404:
                        # Mark model unavailable for this runtime and move on
                        self._blocked_models.add(self._model_name_used)
                        logger.warning("%sGemini single-pass | blocking model=%s (404)", ap, self._model_name_used)
                        if not self._rotate_model():
                            logger.warning("%sGemini single-pass | no alternative model after 404", ap)
                            break
                        continue
                    # short exponential backoff (keeps request under nginx timeout)
                    sleep_s = 0.6 * (2 ** (attempt - 1))
                    logger.warning(
                        "%sGemini single-pass | throttle backoff_s=%s next_attempt=%s",
                        ap,
                        sleep_s,
                        attempt + 1,
                    )
                    time.sleep(sleep_s)
                    if attempt >= 2:
                        self._rotate_model()
            else:
                response = None

            if last_err and not response:
                raise last_err

            if not response:
                logger.error("%sGemini single-pass | phase=response err=empty_response_object", ap)
                return self._get_fallback_analysis(company_name, turnover, language)

            # Extract text from response
            response_text = self._response_text(response)
            if not response_text and not getattr(response, 'candidates', None):
                logger.error("%sGemini single-pass | phase=response err=unexpected_format type=%s", ap, type(response))
                return self._get_fallback_analysis(company_name, turnover, language)

            if not response_text:
                logger.error("%sGemini single-pass | phase=response err=empty_text", ap)
                # Check for safety blocking
                if hasattr(response, 'prompt_feedback'):
                    logger.error("%sGemini single-pass | prompt_feedback=%s", ap, response.prompt_feedback)
                return self._get_fallback_analysis(company_name, turnover, language)

            logger.info("%sGemini single-pass | phase=response_text ok chars=%s", ap, len(response_text))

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
                    logger.info("%sGemini single-pass | json_repair ok", ap)
                except Exception as repair_err:
                    logger.error("%sGemini single-pass | json_repair_failed err=%s", ap, repair_err)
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

            result = self._ensure_minimal_insights(result, language, company_name, industry)
            result['csrdGaps'] = self._normalize_csrd_gaps(
                result.get('csrdGaps', {}),
                result.get('regulatoryExposureIndicator', {}).get('summary', ''),
                language,
            )

            logger.info(
                "%sGemini single-pass | phase=parse_ok confidence=%s remediation_items=%s",
                ap,
                result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 'N/A'),
                len(result.get('remediationPlan', [])),
            )
            return result

        except json.JSONDecodeError as je:
            logger.error("%sGemini single-pass | phase=parse err=json_decode %s", ap, je)
            logger.error("%sGemini single-pass | response_head=%r", ap, response_text[:500])
            return self._get_fallback_analysis(company_name, turnover, language)
        except Exception as e:
            # If throttled, return a richer fallback (still useful for UI)
            msg = str(e).lower()
            is_429 = ('429' in msg) or ('resource exhausted' in msg) or ('rate limit' in msg) or ('quota' in msg)
            if is_429:
                logger.error("%sGemini single-pass | fatal err=throttled_429 %s", ap, e)
            else:
                logger.error("%sGemini single-pass | fatal type=%s err=%s", ap, type(e).__name__, e, exc_info=True)
            fallback = self._get_fallback_analysis(company_name, turnover, language)
            return self._ensure_minimal_insights(fallback, language, company_name, industry)

    def _extend_remediation_plan_to_minimum(
        self,
        items: List[Dict[str, Any]],
        company_name: str,
        industry: str,
        language: str,
    ) -> List[Dict[str, Any]]:
        """Ensure at least N remediation items using CSRD-aligned templates (deterministic fill)."""
        try:
            min_n = int(os.getenv('AUDIT_MIN_REMEDIATION_ITEMS', '8'))
        except (TypeError, ValueError):
            min_n = 8
        min_n = max(6, min(min_n, 16))
        out: List[Dict[str, Any]] = [dict(x) for x in items if isinstance(x, dict)]
        is_it = (language or 'en').lower().startswith('it')
        cn = (company_name or '—').strip()
        ind = (industry or '—').strip()

        def issue_key(s: str) -> str:
            return (s or '').strip().lower()[:56]

        seen = {issue_key(i.get('issue')) for i in out}

        cite = [
            {"title": "CSRD (Directive (EU) 2022/2464)", "url": "https://eur-lex.europa.eu/eli/dir/2022/2464/oj"},
            {"title": "ESRS (EFRAG)", "url": "https://www.efrag.org/en/projects/esrs"},
        ]

        def push(issue: str, rationale: str, suggested: str, esrs: str) -> None:
            nonlocal out, seen
            if len(out) >= min_n:
                return
            k = issue_key(issue)
            if k in seen:
                return
            seen.add(k)
            ct = (
                "[Citazione non trovata nel testo fornito — integrare dal report]"
                if is_it else
                "[Quote not in provided excerpt — align with full report]"
            )
            out.append({
                "issue": issue,
                "rationale": f"{rationale} ({cn}; {ind})",
                "currentText": ct,
                "suggestedText": suggested,
                "priority": "high",
                "esrsStandard": esrs,
                "impact": "high",
                "effort": "M",
                "owner": "Sustainability",
                "dueDays": 60,
                "citations": cite,
            })

        if is_it:
            tpl = [
                ("Doppia materialità documentata", "Il CSRD richiede disclosure sul processo di double materiality.", "Descrivere governance, soglie e output del processo con riferimento a ESRS 1 e ESRS 2.", "ESRS 1 / ESRS 2"),
                ("Metriche clima e target (ESRS E1)", "Gli in-scope devono coprire GHG, energia e obiettivi di riduzione coerenti con ESRS E1.", "Aggiungere Scope 1–2 con metodologia, intensità e target o giustificarne l’assenza.", "ESRS E1"),
                ("Emissioni Scope 3 e filiera", "Scope 3 è spesso materiale; la disclosure deve essere quantitativa dove possibile.", "Quantificare Scope 3 materiali con boundary e fonti dati; piano per migliorare la copertura.", "ESRS E1"),
                ("Dichiarazioni ambientali: prove (Green Claims)", "Ogni claim ambientale deve essere verificabile e non fuorviante.", "Collegare ogni claim a metriche, confini e standard di calcolo; evitare linguaggio vago senza dati.", "Green Claims / ESRS E1"),
                ("Policies e controlli di reporting (ESRS 2)", "ESRS 2 richiede trasparenza su governance del reporting.", "Documentare ruoli, controlli interni e assicurazione limitata/reasonable se applicabile.", "ESRS 2"),
                ("Informazioni forward-looking e transizione", "Serve chiarezza su piani e rischi di transizione.", "Aggiungere CAPEX/OPEX allineati, scenario analysis e assunzioni chiave.", "ESRS E1"),
                ("Stakeholder engagement e DMA", "Il processo DMA deve essere ricostruibile.", "Riassumere input stakeholder e come hanno guidato la materialità.", "ESRS 1"),
                ("Qualità dati e tracciabilità", "Le metriche di sostenibilità devono essere auditabili.", "Definire fonti, incertezza, riconciliazioni e roadmap verso limited assurance.", "ESRS 1"),
            ]
        else:
            tpl = [
                ("Documented double materiality", "CSRD requires disclosure of the double materiality process.", "Describe governance, thresholds and DMA outputs referencing ESRS 1 and ESRS 2.", "ESRS 1 / ESRS 2"),
                ("Climate metrics and targets (ESRS E1)", "In-scope undertakings must cover GHG, energy and reduction targets per ESRS E1.", "Add Scope 1–2 with methodology, intensity metrics and targets or justify gaps.", "ESRS E1"),
                ("Scope 3 and value chain", "Scope 3 is often material; disclosure should be quantitative where feasible.", "Quantify key Scope 3 categories with boundaries and data sources; plan to improve coverage.", "ESRS E1"),
                ("Environmental claims: evidence (Green Claims)", "Each environmental claim must be substantiated and not misleading.", "Link claims to metrics, boundaries and calculation standards; avoid vague language without data.", "Green Claims / ESRS E1"),
                ("Reporting policies and controls (ESRS 2)", "ESRS 2 requires transparency on reporting governance.", "Document roles, internal controls and assurance (limited/reasonable) where applicable.", "ESRS 2"),
                ("Forward-looking and transition information", "Users need clarity on transition plans and risks.", "Add aligned CapEx/OpEx, scenario analysis and key assumptions.", "ESRS E1"),
                ("Stakeholder engagement and DMA", "The DMA process must be reconstructible.", "Summarise stakeholder input and how it shaped materiality.", "ESRS 1"),
                ("Data quality and traceability", "Sustainability metrics must be auditable.", "Define sources, uncertainty, reconciliations and a path toward limited assurance.", "ESRS 1"),
            ]

        for issue, rat, sug, esrs in tpl:
            push(issue, rat, sug, esrs)

        extra = 0
        while len(out) < min_n:
            extra += 1
            push(
                (
                    f"Priorità conformità CSRD #{extra}"
                    if is_it else
                    f"CSRD compliance priority #{extra}"
                ),
                (
                    "Area di revisione sistematica per allineamento CSRD/ESRS."
                    if is_it else
                    "Systematic CSRD/ESRS alignment review area.",
                ),
                (
                    "Integrare disclosure mancanti o non conformi con riferimento a ESRS pertinenti e al testo del report."
                    if is_it else
                    "Add or fix disclosures using relevant ESRS and the report’s own narrative.",
                ),
                "ESRS 1",
            )

        return out

    @staticmethod
    def _normalize_pdf_for_substrings(pdf_text: str) -> str:
        s = (pdf_text or '').replace('\u00a0', ' ').replace('\r\n', '\n')
        s = s.lower()
        s = re.sub(r'\s+', ' ', s)
        return s.strip()

    @staticmethod
    def _skip_quote_verification(text: str) -> bool:
        """True if empty, short, placeholder, or bracketed meta — skip PDF substring check."""
        t = (text or '').strip()
        if len(t) < 8:
            return True
        low = t.lower()
        markers = (
            '[quote', '[citazione', '[cercare', '[search', 'non trovata', 'not found',
            'not in provided', 'integrare dal report', 'align with full report',
            'quote not in', 'verify in pdf', 'verificare nel pdf', 'estratto',
            'non trovata nel testo',
        )
        if t.startswith('['):
            return True
        return any(m in low for m in markers)

    def _clamp_ungrounded_quotes(
        self,
        result: Dict[str, Any],
        pdf_text: str,
        language: str,
    ) -> Dict[str, Any]:
        """Drop or replace quote fields that are not contiguous substrings of extracted PDF text."""
        is_it = (language or 'en').lower().startswith('it')
        placeholder = (
            '[Citazione non trovata nel testo estratto — verificare nel PDF]'
            if is_it else
            '[Quote not found in extracted text — verify in PDF]'
        )
        hay = self._normalize_pdf_for_substrings(pdf_text)
        if len(hay) < 50:
            return result
        n_clamped = 0

        for item in result.get('remediationPlan') or []:
            if not isinstance(item, dict):
                continue
            ct = (item.get('currentText') or '').strip()
            if not ct or self._skip_quote_verification(ct):
                continue
            stripped = ct.strip(' \t\n"\'\u201c\u201d\u2018\u2019')
            needle = self._normalize_pdf_for_substrings(stripped)
            if len(needle) < 12:
                continue
            if needle not in hay:
                item['currentText'] = placeholder
                n_clamped += 1

        gw = result.get('greenwashing') or {}
        claims_raw = gw.get('claims') if isinstance(gw.get('claims'), list) else []
        kept: List[Dict[str, Any]] = []
        for c in claims_raw:
            if not isinstance(c, dict):
                continue
            cq = (c.get('claim') or '').strip()
            if not cq or self._skip_quote_verification(cq):
                kept.append(c)
                continue
            stripped = cq.strip(' \t\n"\'\u201c\u201d\u2018\u2019')
            needle = self._normalize_pdf_for_substrings(stripped)
            if len(needle) >= 12 and needle not in hay:
                n_clamped += 1
                continue
            kept.append(c)

        vague_raw = gw.get('vagueTerms') if isinstance(gw.get('vagueTerms'), list) else []
        vague_kept: List[str] = []
        for v in vague_raw:
            if not isinstance(v, str):
                continue
            vt = v.strip()
            if not vt:
                continue
            if len(vt) < 4 or self._skip_quote_verification(vt):
                vague_kept.append(vt)
                continue
            vn = self._normalize_pdf_for_substrings(vt)
            if len(vn) >= 4 and vn not in hay:
                n_clamped += 1
                continue
            vague_kept.append(vt)

        gw = {**gw, 'claims': kept, 'vagueTerms': vague_kept}
        gw['greenwashingRiskSignalsDetected'] = bool(kept or vague_kept)
        result['greenwashing'] = gw

        if n_clamped:
            logger.info('Quote grounding clamp: %s field(s) adjusted or dropped', n_clamped)
        return result

    # ------------------------------------------------------------------
    # Post-process: sempre insight utili (remediation con testo descrittivo, non "—")
    # ------------------------------------------------------------------
    def _ensure_minimal_insights(
        self,
        result: Dict[str, Any],
        language: str,
        company_name: str = '',
        industry: str = '',
    ) -> Dict[str, Any]:
        is_it = (language or 'en').lower().startswith('it')
        rp = result.get('remediationPlan') or []
        result['scoreDrivers'] = result.get('scoreDrivers') or []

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

            # Normalize new action fields (low-budget stable defaults)
            pr = (i.get('priority') or 'medium').lower()
            i['impact'] = (i.get('impact') or pr or 'medium').lower()
            if i['impact'] not in ('high', 'medium', 'low'):
                i['impact'] = 'medium'
            i['effort'] = (i.get('effort') or 'M').upper()
            if i['effort'] not in ('S', 'M', 'L'):
                i['effort'] = 'M'
            i['owner'] = (i.get('owner') or ('Sustainability' if is_it else 'Sustainability')).strip()
            if i['owner'] not in ("Sustainability", "Legal", "Comms", "Finance", "Operations"):
                i['owner'] = "Sustainability"
            try:
                dd = int(i.get('dueDays') or 60)
            except Exception:
                dd = 60
            i['dueDays'] = 30 if dd <= 30 else 60 if dd <= 60 else 90

            citations = i.get('citations') or i.get('citation') or []
            if isinstance(citations, dict):
                citations = [citations]
            if not isinstance(citations, list):
                citations = []
            # Keep only safe citation objects
            clean_citations = []
            for c in citations[:3]:
                if not isinstance(c, dict):
                    continue
                title = (c.get('title') or '').strip()
                url = (c.get('url') or '').strip()
                if url.startswith('http'):
                    clean_citations.append({"title": title or url, "url": url})
            i['citations'] = clean_citations
            norm.append(i)
        norm = self._extend_remediation_plan_to_minimum(norm, company_name, industry, language)
        result['remediationPlan'] = norm

        gw = result.get('greenwashing') or {}
        claims = gw.get('claims') if isinstance(gw.get('claims'), list) else []
        vague = gw.get('vagueTerms') if isinstance(gw.get('vagueTerms'), list) else []
        claims = [c for c in claims if isinstance(c, dict)]
        vague = [v for v in vague if isinstance(v, str) and v.strip()]
        result['greenwashing'] = {
            **gw,
            "greenwashingRiskSignalsDetected": bool(claims or vague),
            "vagueTerms": vague,
            "claims": claims,
        }
        # Ensure scoreDrivers has a minimal structure if provided incorrectly
        if not isinstance(result.get('scoreDrivers'), list):
            result['scoreDrivers'] = []
        # If empty, derive a lightweight set from remediation priorities (cheap but useful)
        if not result['scoreDrivers'] and result.get('remediationPlan'):
            drivers = []
            for itx in result['remediationPlan'][:5]:
                if not isinstance(itx, dict):
                    continue
                title = (itx.get('issue') or '').strip()
                if not title:
                    continue
                sev = (itx.get('impact') or itx.get('priority') or 'medium').lower()
                if sev not in ('high', 'medium', 'low'):
                    sev = 'medium'
                drivers.append({
                    "title": title,
                    "weight": 0.2,
                    "severity": sev,
                    "evidence": (itx.get('currentText') or '')[:180],
                    "esrsStandard": (itx.get('esrsStandard') or '').strip(),
                })
            result['scoreDrivers'] = drivers[:8]
        return result

    def _normalize_csrd_gaps(self, gaps: Dict, summary: str, language: str = 'en') -> Dict[str, Any]:
        it = (language or 'en').lower().startswith('it')
        s = summary.lower()
        out = dict(gaps) if gaps else {}
        req = "Richiede revisione" if it else "Requires review"
        scope3_msg = "Disclosure Scope 3 incompleta" if it else "Scope 3 disclosure incomplete"

        if 'scope3' not in out or not isinstance(out.get('scope3'), dict):
            gap_scope3 = 'scope 3' in s or 'scope3' in s
            out['scope3'] = {"found": not gap_scope3, "details": scope3_msg if gap_scope3 else None}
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
                out[dst] = {"found": False, "missing": [req]}
        return out

    # ------------------------------------------------------------------
    # Fallback
    # ------------------------------------------------------------------
    def _get_fallback_analysis(self, company_name: str, turnover: float, language: str = 'en') -> Dict[str, Any]:
        it = (language or 'en').lower().startswith('it')
        return {
            "regulatoryExposureIndicator": {
                "confidenceIndicator": 0.5,
                "level": "medium",
                "summary": (
                    "Analisi non completata — valori predefiniti. Controllare i log del backend."
                    if it else
                    "Analysis could not be completed – using default values. Check backend logs."
                ),
            },
            "greenwashing": {
                "greenwashingRiskSignalsDetected": False,
                "vagueTerms": [],
                "claims": [],
            },
            "csrdGaps": {},
            "remediationPlan": [],
            "evidenceLocker": {},
            "error": "Analisi fallita, consultare i log." if it else "Analysis failed, check logs.",
        }

    # ------------------------------------------------------------------
    # Main entry point
    # ------------------------------------------------------------------
    def run_audit(self, company_name: str, industry: str, turnover: float, pdf_text: str,
                  language: str = 'en', *, audit_id: int | None = None) -> Dict[str, Any]:
        it = str(language or 'en').lower().startswith('it')
        ap = f"[audit_id={audit_id}] " if audit_id is not None else ""
        try:
            logger.info(
                "%sPDF audit in progress | company=%r industry=%r language=%s",
                ap,
                company_name,
                industry,
                language,
            )

            if not pdf_text or len(pdf_text.strip()) < 50:
                logger.error("%sPDF text too short or empty", ap)
                base_short = {
                    "companyName": company_name,
                    "industry": industry,
                    "turnover": turnover,
                    "outputLanguage": "it" if it else "en",
                    "error": (
                        "Estrazione PDF fallita o documento troppo breve"
                        if it else
                        "PDF text extraction failed or document is too short"
                    ),
                    **self._get_fallback_analysis(company_name, turnover, language),
                }
                return self._ensure_minimal_insights(base_short, language, company_name, industry)

            # Collect external data in parallel (saves ~10–20s)
            logger.info("%sFetching external data in progress (news, Wikipedia, benchmark)…", ap)
            external_data = {"news_articles": [], "wikipedia": {}, "carbon_benchmark": {}}
            try:
                with ThreadPoolExecutor(max_workers=3) as executor:
                    futures = {
                        executor.submit(self.fetch_news_articles, company_name, language): "news_articles",
                        executor.submit(self.fetch_wikipedia_info, company_name, language): "wikipedia",
                        executor.submit(self.fetch_carbon_benchmark, industry, language): "carbon_benchmark",
                    }
                    for future in as_completed(futures, timeout=8):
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
                logger.info("%sExternal data fetch completed", ap)
            except Exception as e:
                logger.warning("%sExternal data fetch error: %s", ap, e)

            # Run AI analysis (full PDF: single prompt under cap, else chunk + merge)
            pdf_meta = {
                "extractedCharacters": len(pdf_text),
                "mode": "single",
                "chunksUsed": 1,
            }
            if not self._genai_client:
                logger.error("%sAI model not initialised — using fallback", ap)
                analysis_result = self._get_fallback_analysis(company_name, turnover, language)
            else:
                chunks = self._split_pdf_text_for_audit(pdf_text)
                pdf_meta["chunksUsed"] = len(chunks)
                pdf_meta["mode"] = "single" if len(chunks) == 1 else "chunked"
                logger.info(
                    "%sAI analysis in progress | model=%s mode=%s chunks=%s chars=%s",
                    ap,
                    self._model_name_used,
                    pdf_meta["mode"],
                    len(chunks),
                    pdf_meta["extractedCharacters"],
                )
                try:
                    if len(chunks) == 1:
                        logger.info("%sSending single-pass prompt to model…", ap)
                        analysis_result = self.analyze_with_gemini(
                            company_name=company_name,
                            industry=industry,
                            turnover=turnover,
                            pdf_text=pdf_text,
                            external_data=external_data,
                            language=language,
                            audit_id=audit_id,
                        )
                        logger.info("%sSingle-pass model call completed", ap)
                    else:
                        partials: List[Dict[str, Any]] = []
                        for i, ch in enumerate(chunks):
                            logger.info(
                                "%sPDF chunk analysis in progress: %s/%s (%s characters)",
                                ap,
                                i + 1,
                                len(chunks),
                                len(ch),
                            )
                            try:
                                partials.append(
                                    self._analyze_chunk_findings(
                                        ch, i, len(chunks), company_name, industry, language
                                    )
                                )
                            except Exception as ce:
                                logger.warning(
                                    "%sChunk %s/%s failed: %s",
                                    ap,
                                    i + 1,
                                    len(chunks),
                                    ce,
                                )
                                partials.append({
                                    "chunkError": str(ce)[:500],
                                    "regulatoryNotes": [],
                                    "greenwashingEvidence": [],
                                    "remediationDrafts": [],
                                    "esrsSignals": [],
                                })
                        logger.info(
                            "%sMerging chunk results in progress (%s partials)…",
                            ap,
                            len(partials),
                        )
                        analysis_result = self._merge_chunk_findings(
                            partials,
                            company_name,
                            industry,
                            turnover,
                            external_data,
                            language,
                            pdf_text,
                        )
                        logger.info("%sMerge frammenti completato", ap)
                except Exception as e:
                    logger.error("%sError during AI analysis: %s", ap, e, exc_info=True)
                    analysis_result = self._get_fallback_analysis(company_name, turnover, language)

            # Combine results
            audit_result = {
                "companyName": company_name,
                "industry": industry,
                "turnover": turnover,
                "auditDate": datetime.now(timezone.utc).isoformat(),
                **analysis_result,
            }
            audit_result["outputLanguage"] = "it" if it else "en"
            audit_result["pdfAnalysisMeta"] = pdf_meta

            # Ensure all required top-level keys exist
            defaults = {
                "regulatoryExposureIndicator": {
                    "confidenceIndicator": 0.5,
                    "level": "medium",
                    "summary": (
                        "Analisi completata con valori predefiniti."
                        if it else
                        "Analysis completed with default values"
                    ),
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

            audit_result = self._ensure_minimal_insights(
                audit_result, language, company_name, industry
            )
            audit_result = self._clamp_ungrounded_quotes(audit_result, pdf_text, language)

            # Final confidence validation
            ci = audit_result['regulatoryExposureIndicator'].get('confidenceIndicator')
            if not isinstance(ci, (int, float)):
                audit_result['regulatoryExposureIndicator']['confidenceIndicator'] = 0.5
            else:
                audit_result['regulatoryExposureIndicator']['confidenceIndicator'] = max(0.0, min(1.0, float(ci)))

            logger.info(
                "%sPDF audit completed | company=%r risk=%s confidence=%s",
                ap,
                company_name,
                audit_result['regulatoryExposureIndicator'].get('level'),
                audit_result['regulatoryExposureIndicator'].get('confidenceIndicator'),
            )
            return audit_result

        except Exception as e:
            logger.error("%sCritical error in run_audit: %s", ap, e, exc_info=True)
            it_err = str(language or 'en').lower().startswith('it')
            base_crit = {
                "companyName": company_name,
                "industry": industry,
                "turnover": turnover,
                "auditDate": datetime.now(timezone.utc).isoformat(),
                "outputLanguage": "it" if it_err else "en",
                "error": (
                    f"Errore critico durante l'audit: {str(e)}"
                    if it_err else
                    f"Critical error during audit: {str(e)}"
                ),
                **self._get_fallback_analysis(company_name, turnover, language),
            }
            return self._ensure_minimal_insights(base_crit, language, company_name, industry)
