"""AI pre-audit: external contextual signals + one Gemini call over the report text.

The tool reports what is *present or missing* in the report and flags *potential* risk
signals. It never makes a compliance determination.
"""
import json
import logging
import os
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from typing import Any, Dict, List
from urllib.parse import quote

import requests
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

HTTP_HEADERS = {"User-Agent": "VeriGreen-demo/1.0 (local MVP)"}

ESRS_STANDARDS = [
    ("E1", "Climate change"),
    ("E2", "Pollution"),
    ("E3", "Water and marine resources"),
    ("E4", "Biodiversity and ecosystems"),
    ("E5", "Resource use and circular economy"),
    ("S1", "Own workforce"),
    ("S2", "Workers in the value chain"),
    ("S3", "Affected communities"),
    ("S4", "Consumers and end-users"),
    ("G1", "Business conduct"),
]
STATUSES = {"indicated", "partial", "missing"}
LEVELS = {"high", "medium", "low"}
CLAIM_TYPES = {"vague_term", "unsubstantiated", "missing_context"}
VERDICTS = {"POTENTIAL_INCONSISTENCY", "CONSISTENT_WITH", "REQUIRES_FURTHER_REVIEW"}

# Illustrative sector intensities (tCO2e per EUR 1M revenue): rough orders of magnitude for
# a demo, NOT authoritative figures. Replace with a real dataset for serious use.
SECTOR_INTENSITY = {
    "energy": 900, "utilities": 900, "manufacturing": 300, "chemicals": 450,
    "automotive": 150, "construction": 200, "transport": 500, "logistics": 500,
    "agriculture": 600, "food": 250, "retail": 60, "fashion": 80,
    "technology": 25, "finance": 10, "services": 20,
}
DEFAULT_INTENSITY = 150

PROMPT_TEMPLATE = """You are an AI-assisted pre-audit tool specializing in EU CSRD
and Green Claims Directive 2026 risk screening.

IMPORTANT: Analyze the ACTUAL CONTENT of the sustainability report below.
Do NOT use generic responses. Your analysis must be SPECIFIC to this
company and this report. This is a preliminary assessment tool for
early-warning purposes only, not a final compliance determination.

Rules:
- Check for PRESENCE / ABSENCE of disclosures. Do not make compliance judgments. Use cautious
  language: "indicated", "requires review", "potential issue", "potential risk signal".
  Never write "compliant", "violation" or "greenwashing detected".
- Quotes (greenwashing claims, remediation currentText, evidenceLocker corporateClaim) MUST be exact,
  contiguous substrings copied from the REPORT TEXT. If you cannot quote exactly, omit the item.
- News, Wikipedia and benchmark data are CONTEXTUAL SIGNALS for consistency checks only, never proof.
  Never present them as if they came from the report.

COMPANY: {company_name}
INDUSTRY: {industry}
ANNUAL TURNOVER: EUR {turnover:,.0f}

=== REPORT TEXT (first {chars:,} characters) ===
{report_text}
=== END REPORT TEXT ===

=== EXTERNAL CONTEXT (signals only) ===
{external_context}
=== END EXTERNAL CONTEXT ===

What to check:
1. Scope 1, 2, 3 emissions: whether quantitative data, baselines and targets are present.
2. Double materiality: both impact materiality and financial materiality assessments.
3. ESRS standards (E1-E5, S1-S4, G1): presence of required disclosures for each standard.
4. Quantitative data requirements: baselines, targets, trends (3+ years), methodologies.
5. Greenwashing risk signals:
   - vague_term: words like "eco-friendly", "sustainable", "green" without substantiation
   - unsubstantiated: environmental statements without Life Cycle Assessment (LCA) proof
   - missing_context: claims that lack quantitative data or methodologies
6. Evidence locker: compare specific report claims with the external context. Only include a
   comparison when an external item is actually relevant to the claim.
7. Remediation: concrete rewrites of problematic report sentences.

Return ONLY valid JSON with exactly this structure:
{{
  "regulatoryExposure": {{
    "level": "high|medium|low",
    "confidence": 0.0-1.0,
    "summary": "3-5 sentences specific to this report",
    "reasons": ["specific gap or signal found in this report"]
  }},
  "emissions": {{
    "scope1": {{"quantified": true, "baseline": true, "target": false, "note": "..."}},
    "scope2": {{"quantified": true, "baseline": false, "target": false, "note": "..."}},
    "scope3": {{"quantified": false, "baseline": false, "target": false, "note": "..."}}
  }},
  "doubleMateriality": {{"impactMateriality": true, "financialMateriality": false, "note": "..."}},
  "quantitativeData": {{"baselines": true, "targets": false, "trends3Years": false, "methodologies": false, "note": "..."}},
  "esrs": [
    {{"code": "E1", "status": "indicated|partial|missing", "found": ["..."], "missing": ["..."]}}
  ],
  "greenwashing": {{
    "riskSignalsDetected": true,
    "vagueTerms": ["eco-friendly"],
    "claims": [{{"claim": "exact quote from report", "type": "vague_term|unsubstantiated|missing_context",
                 "issue": "why it is a potential risk signal", "severity": "high|medium|low"}}]
  }},
  "evidenceLocker": [
    {{"corporateClaim": "exact claim from report", "externalFact": "external contextual signal",
      "source": "news|wikipedia|carbon_benchmark", "sourceUrl": "URL to source",
      "verdict": "POTENTIAL_INCONSISTENCY|CONSISTENT_WITH|REQUIRES_FURTHER_REVIEW"}}
  ],
  "remediationPlan": [
    {{"issue": "description of the potential issue", "currentText": "exact quote from report",
      "suggestedText": "suggested replacement text",
      "rationale": "why the change may reduce regulatory exposure risk",
      "priority": "high|medium|low", "esrsStandard": "E1"}}
  ]
}}
Include all 10 ESRS standards in "esrs". Aim for up to 8 remediation items, only well-grounded ones."""


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "")).strip().lower()


def _parse_json(raw: str) -> dict:
    raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", (raw or "").strip())
    start, end = raw.find("{"), raw.rfind("}")
    return json.loads(raw[start:end + 1] if start != -1 else raw)


class AuditorService:
    def __init__(self):
        self.google_api_key = os.getenv('GOOGLE_API_KEY')
        self.news_api_key = os.getenv('NEWS_API_KEY')
        self.carbon_api_key = os.getenv('CARBON_INTERFACE_API_KEY')
        self.carbon_country = os.getenv('CARBON_INTERFACE_COUNTRY', 'de')
        self.max_chars = int(os.getenv('MAX_REPORT_CHARS', '100000'))

        self.model_name = os.getenv('GEMINI_MODEL', 'gemini-3.5-flash')
        self.client = genai.Client(api_key=self.google_api_key) if self.google_api_key else None

    # ------------------------------------------------------------------
    # External contextual signals (each fails soft)
    # ------------------------------------------------------------------
    def fetch_news_articles(self, company_name: str) -> List[Dict[str, Any]]:
        if not self.news_api_key:
            return []
        try:
            url = "https://newsapi.org/v2/everything"
            params = {
                "q": f"{company_name} environmental regulatory action OR concern OR issue",
                "language": "en",
                "sortBy": "relevancy",
                "pageSize": 5,
                "apiKey": self.news_api_key,
            }
            response = requests.get(url, params=params, headers=HTTP_HEADERS, timeout=10)
            response.raise_for_status()
            articles = response.json().get('articles', [])
            # Sort by publishedAt for consistent ordering
            articles = sorted(articles, key=lambda x: x.get('publishedAt', ''), reverse=True)[:3]
            return [
                {
                    "title": a.get("title", ""),
                    "description": (a.get("description") or "")[:300],
                    "url": a.get("url", ""),
                    "source": (a.get("source") or {}).get("name", ""),
                    "publishedAt": a.get("publishedAt", ""),
                }
                for a in articles
            ]
        except Exception as e:
            logger.warning("NewsAPI failed: %s", e)
            return []

    def fetch_wikipedia_info(self, company_name: str) -> Dict[str, Any]:
        """Fetch company information from MediaWiki API."""
        try:
            url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + quote(company_name.replace(" ", "_"))
            response = requests.get(url, headers=HTTP_HEADERS, timeout=10)
            if response.status_code == 200:
                data = response.json()
                summary = data.get('extract', '')
                return {
                    "summary": summary,
                    "url": data.get('content_urls', {}).get('desktop', {}).get('page', ''),
                }
            return {}
        except Exception:
            return {}

    def fetch_carbon_benchmark(self, industry: str) -> Dict[str, Any]:
        """Sector CO2 benchmark, enriched with a grid emission factor from Carbon Interface."""
        key = (industry or "").strip().lower()
        benchmark = {
            "sector_average": next((v for k, v in SECTOR_INTENSITY.items() if k in key), DEFAULT_INTENSITY),
            "unit": "tCO2e per €1M revenue",
            "source": "Illustrative sector reference (demo values)",
            "industry": industry,
        }
        if not self.carbon_api_key:
            logger.info("CARBON_INTERFACE_API_KEY not set: grid emission factor skipped")
            return benchmark
        try:
            url = "https://www.carboninterface.com/api/v1/estimates"
            headers = {
                "Authorization": f"Bearer {self.carbon_api_key}",
                "Content-Type": "application/json",
                **HTTP_HEADERS,
            }
            payload = {"type": "electricity", "electricity_unit": "mwh",
                       "electricity_value": 1, "country": self.carbon_country}
            response = requests.post(url, headers=headers, json=payload, timeout=10)
            response.raise_for_status()
            benchmark["grid_factor"] = {
                "value": response.json()["data"]["attributes"]["carbon_kg"],
                "unit": f"kgCO2e per MWh ({self.carbon_country.upper()} grid)",
                "source": "Carbon Interface",
            }
        except Exception as e:
            logger.warning("Carbon Interface failed: %s", e)
            benchmark["error"] = str(e)
        return benchmark

    def fetch_external_data(self, company_name: str, industry: str) -> Dict[str, Any]:
        """Run the three fetchers in parallel."""
        with ThreadPoolExecutor(max_workers=3) as pool:
            news = pool.submit(self.fetch_news_articles, company_name)
            wiki = pool.submit(self.fetch_wikipedia_info, company_name)
            carbon = pool.submit(self.fetch_carbon_benchmark, industry)
            return {"news_articles": news.result(), "wikipedia": wiki.result(),
                    "carbon_benchmark": carbon.result()}

    @staticmethod
    def _format_external_context(ctx: Dict[str, Any]) -> str:
        lines = []
        for a in ctx.get("news_articles", []):
            lines.append(f"- NEWS ({a['publishedAt'][:10]}, {a['source']}): {a['title']} - {a['description']} [{a['url']}]")
        wiki = ctx.get("wikipedia") or {}
        if wiki.get("summary"):
            lines.append(f"- WIKIPEDIA: {wiki['summary'][:800]} [{wiki.get('url', '')}]")
        bench = ctx.get("carbon_benchmark") or {}
        if bench:
            lines.append(f"- CARBON BENCHMARK: sector average ~{bench['sector_average']} {bench['unit']} "
                         f"for '{bench['industry']}' ({bench['source']})")
            if bench.get("grid_factor"):
                g = bench["grid_factor"]
                lines.append(f"- GRID FACTOR: {g['value']} {g['unit']} ({g['source']})")
        return "\n".join(lines) or "No external context available."

    # ------------------------------------------------------------------
    # AI analysis
    # ------------------------------------------------------------------
    def analyze_with_gemini(self, company_name: str, industry: str,
                            turnover: float, pdf_text: str,
                            external_data: Dict[str, Any]) -> Dict[str, Any]:
        if not self.client:
            raise RuntimeError("GOOGLE_API_KEY is not set: add it to .env and restart.")

        # Truncate to first 100k chars for consistency
        max_chars = self.max_chars if len(pdf_text) > self.max_chars else len(pdf_text)
        text_to_analyze = pdf_text[:max_chars]

        prompt = PROMPT_TEMPLATE.format(
            company_name=company_name, industry=industry, turnover=turnover,
            chars=max_chars, report_text=text_to_analyze,
            external_context=self._format_external_context(external_data),
        )
        config = types.GenerateContentConfig(
            temperature=0.1,  # Low temperature for consistent results
            top_p=0.95,
            top_k=40,
            response_mime_type='application/json',
        )

        response = self.client.models.generate_content(model=self.model_name, contents=prompt, config=config)
        return _parse_json(response.text)

    def run_audit(self, company_name: str, industry: str, turnover: float,
                  pdf_text: str, page_count: int) -> Dict[str, Any]:
        external_data = self.fetch_external_data(company_name, industry)
        raw = self.analyze_with_gemini(company_name, industry, turnover, pdf_text, external_data)
        result = self._normalise_result(raw, pdf_text)
        result.update({
            "companyName": company_name,
            "industry": industry,
            "turnover": turnover,
            "auditDate": datetime.now(timezone.utc).isoformat(),
            "model": self.model_name,
            "document": {
                "pages": page_count,
                "characters": len(pdf_text),
                "charactersAnalyzed": min(len(pdf_text), self.max_chars),
            },
            "externalSources": external_data,
        })
        return result

    # ------------------------------------------------------------------
    # Defensive normalisation: the UI can rely on every field existing,
    # and every "quote" is checked against the extracted report text.
    # ------------------------------------------------------------------
    def _normalise_result(self, raw: Dict[str, Any], pdf_text: str) -> Dict[str, Any]:
        source = _normalise(pdf_text)

        def in_report(text: str) -> bool:
            q = _normalise(text)
            return len(q) >= 8 and q in source

        def level_of(value, default="medium"):
            v = str(value or default).lower()
            return v if v in LEVELS else default

        exp = raw.get("regulatoryExposure") or {}
        try:
            confidence = max(0.0, min(1.0, float(exp.get("confidence", 0.5))))
        except (TypeError, ValueError):
            confidence = 0.5

        emissions = raw.get("emissions") or {}
        scopes = {}
        for s in ("scope1", "scope2", "scope3"):
            d = emissions.get(s) or {}
            scopes[s] = {k: bool(d.get(k)) for k in ("quantified", "baseline", "target")}
            scopes[s]["note"] = d.get("note", "")

        dm = raw.get("doubleMateriality") or {}
        qd = raw.get("quantitativeData") or {}

        by_code = {str(e.get("code", "")).upper(): e for e in raw.get("esrs") or [] if isinstance(e, dict)}
        esrs = []
        for code, name in ESRS_STANDARDS:
            e = by_code.get(code, {})
            status = str(e.get("status", "missing")).lower()
            esrs.append({
                "code": code,
                "name": name,
                "status": status if status in STATUSES else "missing",
                "found": [str(x) for x in e.get("found") or []],
                "missing": [str(x) for x in e.get("missing") or []],
            })

        gw = raw.get("greenwashing") or {}
        claims = []
        for c in gw.get("claims") or []:
            if isinstance(c, dict) and c.get("claim"):
                ctype = str(c.get("type", "")).lower()
                claims.append({**c, "type": ctype if ctype in CLAIM_TYPES else "missing_context",
                               "severity": level_of(c.get("severity")), "verified": in_report(c["claim"])})

        locker = []
        for item in raw.get("evidenceLocker") or []:
            if isinstance(item, dict) and item.get("corporateClaim"):
                verdict = str(item.get("verdict", "")).upper()
                locker.append({**item, "verdict": verdict if verdict in VERDICTS else "REQUIRES_FURTHER_REVIEW",
                               "verified": in_report(item["corporateClaim"])})

        plan = [
            {**r, "priority": level_of(r.get("priority")), "verified": in_report(r.get("currentText", ""))}
            for r in raw.get("remediationPlan") or [] if isinstance(r, dict) and r.get("suggestedText")
        ]

        return {
            "regulatoryExposure": {
                "level": level_of(exp.get("level")),
                "confidence": confidence,
                "summary": exp.get("summary", ""),
                "reasons": [str(x) for x in exp.get("reasons") or []],
            },
            "emissions": scopes,
            "doubleMateriality": {
                "impactMateriality": bool(dm.get("impactMateriality")),
                "financialMateriality": bool(dm.get("financialMateriality")),
                "note": dm.get("note", ""),
            },
            "quantitativeData": {
                **{k: bool(qd.get(k)) for k in ("baselines", "targets", "trends3Years", "methodologies")},
                "note": qd.get("note", ""),
            },
            "esrs": esrs,
            "greenwashing": {
                "riskSignalsDetected": bool(gw.get("riskSignalsDetected")) or bool(claims),
                "vagueTerms": [str(x) for x in gw.get("vagueTerms") or []],
                "claims": claims,
            },
            "evidenceLocker": locker,
            "remediationPlan": plan,
        }
