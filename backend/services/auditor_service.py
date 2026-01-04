import os
import google.generativeai as genai
import requests
from typing import Dict, List, Any
import json

class AuditorService:
    def __init__(self):
        self.google_api_key = os.getenv('GOOGLE_API_KEY')
        self.carbon_api_key = os.getenv('CARBON_INTERFACE_API_KEY')
        self.news_api_key = os.getenv('NEWS_API_KEY')
        
        self.model = None
        if self.google_api_key:
            try:
                genai.configure(api_key=self.google_api_key)
                # Try gemini-2.0-flash first, fallback to gemini-1.5-flash
                try:
                    self.model = genai.GenerativeModel('gemini-2.0-flash-exp')
                except Exception:
                    try:
                        self.model = genai.GenerativeModel('gemini-1.5-flash')
                    except Exception as e2:
                        raise e2
            except Exception:
                pass
    
    def fetch_carbon_benchmark(self, industry: str) -> Dict[str, Any]:
        """Fetch sector CO2 benchmarks from Carbon Interface API."""
        try:
            # Carbon Interface API endpoint (example - adjust based on actual API)
            url = "https://www.carboninterface.com/api/v1/estimates"
            headers = {
                "Authorization": f"Bearer {self.carbon_api_key}",
                "Content-Type": "application/json"
            }
            # This is a placeholder - adjust based on actual Carbon Interface API
            # For now, return industry-specific placeholder
            benchmark = {
                "sector_average": 2.5,
                "unit": "tCO2e per €1M revenue",
                "source": "Carbon Interface",
                "industry": industry
            }
            return benchmark
        except Exception as e:
            return {"sector_average": None, "error": str(e)}
    
    def fetch_news_articles(self, company_name: str) -> List[Dict[str, Any]]:
        """Search for environmental fines/scandals via NewsAPI."""
        try:
            url = "https://newsapi.org/v2/everything"
            params = {
                "q": f"{company_name} environmental regulatory action OR concern OR issue",
                "language": "en",
                "sortBy": "relevancy",
                "pageSize": 5,
                "apiKey": self.news_api_key
            }
            response = requests.get(url, params=params, timeout=10)
            if response.status_code == 200:
                data = response.json()
                articles = data.get('articles', [])
                # Sort by publishedAt to ensure consistent ordering
                articles = sorted(articles, key=lambda x: x.get('publishedAt', ''), reverse=True)[:3]
                return articles
            return []
        except Exception:
            return []
    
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
    
    def analyze_with_gemini(self, company_name: str, industry: str, turnover: float, 
                           pdf_text: str, external_data: Dict[str, Any]) -> Dict[str, Any]:
        """Run preliminary assessment screening using Gemini 1.5 Flash."""
        
        # Use more text if available - Gemini 2.0 Flash can handle up to 1M tokens
        # Use first 100000 chars (approximately 25000 tokens) to ensure we get meaningful content
        max_chars = 100000 if len(pdf_text) > 100000 else len(pdf_text)
        text_to_analyze = pdf_text[:max_chars]
        
        prompt = f"""
You are an AI-assisted pre-audit tool specializing in EU CSRD (Corporate Sustainability Reporting Directive) and Green Claims Directive 2026 risk screening.

IMPORTANT: Analyze the ACTUAL CONTENT of the sustainability report below. Do NOT use generic responses. Your analysis must be SPECIFIC to this company and this report. This is a preliminary assessment tool for early-warning purposes only, not a final compliance determination.

COMPANY CONTEXT:
- Name: {company_name}
- Industry: {industry}
- Annual Turnover: €{turnover:,.0f}

SUSTAINABILITY REPORT CONTENT (Analyze this specific text):
{text_to_analyze}

EXTERNAL DATA (CONTEXTUAL INFORMATION ONLY - NOT LEGAL EVIDENCE):
- Sector CO2 Benchmark: {external_data.get('carbon_benchmark', {}).get('sector_average', 'N/A')} tCO2e per €1M revenue
  NOTE: This benchmark is provided for contextual comparison only. It does not constitute a compliance standard or legal requirement.
- Recent News Articles: {len(external_data.get('news_articles', []))} articles found
  {chr(10).join([f"  * {article.get('title', 'No title')} - {article.get('url', 'No URL')}" for article in external_data.get('news_summary', [])])}
  NOTE: News articles are provided as contextual signals for reputational or consistency checks. They are NOT factual proof or legal evidence.
- Wikipedia Summary: {external_data.get('wikipedia', {}).get('summary', 'N/A')[:500]}
- Wikipedia URL: {external_data.get('wikipedia', {}).get('url', 'N/A')}
  NOTE: Wikipedia information is provided for contextual reference only. It should NOT be treated as authoritative or legally binding.

CRITICAL INSTRUCTIONS:
1. Read the sustainability report content CAREFULLY
2. Look for SPECIFIC claims, numbers, and statements in the report
3. Base your analysis on what is ACTUALLY written in the report, not generic assumptions
4. If you find specific claims, quote them exactly
5. If you find specific numbers (emissions, targets, etc.), use them in your analysis
6. Make your findings SPECIFIC to {company_name} and this particular report
7. Screen for presence/absence of disclosures against ESRS requirements (ESRS 1, ESRS 2, E1-E5, S1-S4, G1)
   IMPORTANT: You are checking for the PRESENCE or ABSENCE of disclosures, NOT making compliance judgments. 
   Report what is present or missing, not whether the company is compliant or non-compliant.

ESRS DISCLOSURE REQUIREMENTS TO SCREEN (PRESENCE/ABSENCE ONLY):

ESRS 1 (General Requirements):
- General requirements for sustainability reporting
- Reporting period clearly stated
- Scope of consolidation defined

ESRS 2 (General Disclosures):
- Governance: Board oversight, sustainability committee, policies
- Strategy: Business model, value chain, impact/risk/opportunity
- Impact, Risk & Opportunity: Materiality assessment process
- Metrics & Targets: KPIs, targets, progress tracking

E1 (Climate Change):
- Transition plan to climate neutrality
- Adaptation plan for climate risks
- Energy consumption (total and by source)
- Renewable energy percentage
- Scope 1, 2, 3 emissions with quantitative data, baselines, and targets

E2 (Pollution):
- Air emissions (GHG and other pollutants)
- Water emissions and discharges
- Waste generation and management

E3 (Water & Marine Resources):
- Water consumption and withdrawal
- Water stress areas identification
- Marine resource impact

E4 (Biodiversity & Ecosystems):
- Biodiversity impact assessment
- Protected areas affected
- Restoration activities

E5 (Resource Use & Circular Economy):
- Material use and consumption
- Circular economy practices
- Waste reduction initiatives

S1 (Own Workforce):
- Diversity & inclusion metrics
- Working conditions
- Training & development programs

S2 (Workers in Value Chain):
- Supply chain workers rights
- Due diligence for workers

S3 (Affected Communities):
- Community impact assessment
- Indigenous rights considerations

S4 (Consumers & End-Users):
- Product safety
- Data privacy
- Marketing practices disclosures

G1 (Business Conduct):
- Board oversight of sustainability
- Sustainability committee
- Policies and procedures
- Due diligence process

DOUBLE MATERIALITY:
- Impact Materiality: Process documented, topics identified, assessment of company's impact on environment/society
- Financial Materiality: Process documented, risks identified, assessment of sustainability risks on company finances
- Both dimensions must be clearly addressed

QUANTITATIVE DATA REQUIREMENTS:
- Baselines for all key metrics
- Targets (short, medium, long-term)
- Trends (minimum 3 years historical data)
- Methodologies for calculation clearly documented

TASK: Perform a preliminary CSRD risk screening based on the ACTUAL CONTENT of the report above. Identify potential gaps and areas for further review against European Sustainability Reporting Standards (ESRS). 

CRITICAL REMINDERS:
- This is an AI-assisted pre-audit screening tool for informational purposes only
- You are identifying PRESENCE or ABSENCE of disclosures, NOT making legal compliance determinations
- External data (news, Wikipedia, benchmarks) is CONTEXTUAL ONLY and should NOT be treated as factual proof
- No definitive legal conclusions should be made
- All findings are PRELIMINARY and require professional review

Return a JSON response with the following structure:

{{
    "disclaimer": "This output is generated for informational and pre-audit screening purposes only and does not constitute legal advice, certification, or a determination of regulatory compliance. All findings are preliminary and require professional review by qualified experts.",
    "csrdGaps": {{
        "note": "The 'found' field indicates PRESENCE or ABSENCE of disclosures, NOT compliance status. This is a preliminary screening only.",
        "scope1": {{"found": boolean, "details": "string", "quantitativeData": boolean, "baseline": boolean, "targets": boolean}},
        "scope2": {{"found": boolean, "details": "string", "quantitativeData": boolean, "baseline": boolean, "targets": boolean}},
        "scope3": {{"found": boolean, "details": "string", "quantitativeData": boolean, "baseline": boolean, "targets": boolean}},
        "doubleMateriality": {{
            "found": boolean,
            "details": "string",
            "impactMateriality": {{"found": boolean, "processDocumented": boolean, "topicsIdentified": []}},
            "financialMateriality": {{"found": boolean, "processDocumented": boolean, "risksIdentified": []}},
            "assessmentProcess": boolean
        }},
        "esrs1": {{
            "found": boolean,
            "generalRequirements": boolean,
            "reportingPeriod": boolean,
            "scopeOfConsolidation": boolean,
            "missing": []
        }},
        "esrs2": {{
            "found": boolean,
            "governance": boolean,
            "strategy": boolean,
            "impactRiskOpportunity": boolean,
            "metricsTargets": boolean,
            "missing": []
        }},
        "e1_climate": {{
            "found": boolean,
            "transitionPlan": boolean,
            "adaptationPlan": boolean,
            "energyConsumption": boolean,
            "renewableEnergy": boolean,
            "missing": []
        }},
        "e2_pollution": {{
            "found": boolean,
            "airEmissions": boolean,
            "waterEmissions": boolean,
            "waste": boolean,
            "missing": []
        }},
        "e3_water": {{
            "found": boolean,
            "waterConsumption": boolean,
            "waterWithdrawal": boolean,
            "waterStress": boolean,
            "missing": []
        }},
        "e4_biodiversity": {{
            "found": boolean,
            "biodiversityImpact": boolean,
            "protectedAreas": boolean,
            "restoration": boolean,
            "missing": []
        }},
        "e5_resources": {{
            "found": boolean,
            "materialUse": boolean,
            "circularEconomy": boolean,
            "wasteReduction": boolean,
            "missing": []
        }},
        "s1_workforce": {{
            "found": boolean,
            "diversity": boolean,
            "workingConditions": boolean,
            "training": boolean,
            "missing": []
        }},
        "s2_valuechain": {{
            "found": boolean,
            "supplyChain": boolean,
            "workersRights": boolean,
            "missing": []
        }},
        "s3_communities": {{
            "found": boolean,
            "communityImpact": boolean,
            "indigenousRights": boolean,
            "missing": []
        }},
        "s4_consumers": {{
            "found": boolean,
            "productSafety": boolean,
            "dataPrivacy": boolean,
            "marketing": boolean,
            "missing": []
        }},
        "g1_governance": {{
            "found": boolean,
            "boardOversight": boolean,
            "sustainabilityCommittee": boolean,
            "policies": boolean,
            "dueDiligence": boolean,
            "missing": []
        }},
        "quantitativeData": {{
            "baselines": boolean,
            "targets": boolean,
            "trends": boolean,
            "methodologies": boolean,
            "missing": []
        }}
    }},
    "greenwashing": {{
        "greenwashingRiskSignalsDetected": boolean,
        "note": "This indicates potential risk signals identified in preliminary screening, NOT a definitive determination of greenwashing.",
        "vagueTerms": ["list of vague terms found"],
        "claims": [
            {{
                "claim": "exact claim text",
                "issue": "why it may require further review",
                "severity": "high|medium|low",
                "note": "Severity is indicative of potential risk level, not a legal determination"
            }}
        ],
        "lcaProof": {{"found": boolean, "details": "string"}}
    }},
    "regulatoryExposureIndicator": {{
        "level": "high|medium|low",
        "note": "This level is INDICATIVE only, based on preliminary risk signals. It does not predict actual regulatory enforcement or outcomes.",
        "confidenceIndicator": 0.0-1.0,
        "confidenceNote": "This represents MODEL CONFIDENCE in the assessment, NOT the probability of regulatory enforcement.",
        "theoreticalMaximumExposure": {turnover * 0.05 if turnover > 0 else 0},
        "exposureNote": "This is an ILLUSTRATIVE calculation showing theoretical maximum exposure under CSRD Article 51. It is NOT an expected or likely outcome, but rather a maximum possible scenario for pre-audit screening purposes only.",
        "reasons": ["list of risk factors"]
    }},
    "evidenceLocker": [
        {{
            "corporateClaim": "exact claim from report",
            "externalFact": "external contextual signal (not legal evidence)",
            "source": "news|wikipedia|carbon_benchmark",
            "sourceUrl": "URL to the source (if available)",
            "verdict": "POTENTIAL_INCONSISTENCY|CONSISTENT_WITH|REQUIRES_FURTHER_REVIEW",
            "note": "External data is provided as contextual signals for consistency checks only. It does not constitute factual proof or legal evidence."
        }}
    ],
    "remediationPlan": [
        {{
            "issue": "description of potential issue",
            "currentText": "current text that may require review",
            "suggestedText": "suggested replacement for consideration",
            "rationale": "why this change may reduce regulatory exposure risk"
        }}
    ]
}}

Return ONLY valid JSON, no markdown formatting.

DISCLAIMER (to be included in your response understanding):
This output is generated for informational and pre-audit screening purposes only and does not constitute legal advice, certification, or a determination of regulatory compliance. All findings are preliminary and require professional review by qualified experts.
"""
        
        try:
            if not self.model:
                raise ValueError("Gemini model not initialized. Check GOOGLE_API_KEY environment variable.")
            
            try:
                response = self.model.generate_content(
                    prompt,
                    generation_config={
                        'temperature': 0.1,  # Lower temperature for more consistent results
                        'top_p': 0.95,       # Higher top_p for more deterministic sampling
                        'top_k': 40,
                    }
                )
            except Exception:
                # Fallback without generation_config
                response = self.model.generate_content(prompt)
            
            # Extract JSON from response
            response_text = response.text.strip()
            
            # Remove markdown code blocks if present
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            
            result = json.loads(response_text.strip())
            return result
        except Exception:
            # Return fallback structure
            return self._get_fallback_analysis(company_name, turnover)
    
    def _get_fallback_analysis(self, company_name: str, turnover: float) -> Dict[str, Any]:
        """Fallback analysis if Gemini fails."""
        return {
            "csrdGaps": {
                "scope1": {"found": False, "details": "Unable to verify"},
                "scope2": {"found": False, "details": "Unable to verify"},
                "scope3": {"found": False, "details": "Unable to verify"},
                "doubleMateriality": {"found": False, "details": "Unable to verify"},
                "esrsDisclosures": {"found": False, "missing": ["Analysis unavailable"]}
            },
            "greenwashing": {
                "greenwashingRiskSignalsDetected": False,
                "vagueTerms": [],
                "claims": [],
                "lcaProof": {"found": False, "details": "Unable to verify"}
            },
            "regulatoryExposureIndicator": {
                "level": "medium",
                "confidenceIndicator": 0.5,
                "theoreticalMaximumExposure": turnover * 0.05 if turnover > 0 else 0,
                "reasons": ["Analysis incomplete - manual review required"]
            },
            "evidenceLocker": [],
            "remediationPlan": []
        }
    
    def run_audit(self, company_name: str, industry: str, turnover: float, pdf_text: str) -> Dict[str, Any]:
        """Main preliminary assessment orchestration method."""
        
        # Step 1: Fetch external data
        carbon_benchmark = self.fetch_carbon_benchmark(industry)
        news_articles = self.fetch_news_articles(company_name)
        wikipedia_info = self.fetch_wikipedia_info(company_name)
        
        # Prepare external data with links for Gemini
        news_summary = []
        for article in news_articles:
            news_summary.append({
                "title": article.get('title', ''),
                "url": article.get('url', ''),
                "description": article.get('description', '')[:200]
            })
        
        external_data = {
            "carbon_benchmark": carbon_benchmark,
            "news_articles": news_articles,
            "wikipedia": wikipedia_info,
            "news_summary": news_summary  # For prompt
        }
        
        # Step 2: Run Gemini analysis
        analysis = self.analyze_with_gemini(
            company_name=company_name,
            industry=industry,
            turnover=turnover,
            pdf_text=pdf_text,
            external_data=external_data
        )
        
        # Step 3: Enhance evidence locker with actual URLs from external data
        enhanced_evidence = []
        for evidence_item in analysis.get("evidenceLocker", []):
            source = evidence_item.get("source", "").lower()
            source_url = evidence_item.get("sourceUrl", "")
            
            # If Gemini didn't provide URL, try to match from external data
            if not source_url or source_url == "N/A":
                if "news" in source and news_articles:
                    # Try to match by title or use first article
                    for article in news_articles:
                        if article.get('url'):
                            source_url = article.get('url')
                            break
                elif "wikipedia" in source and wikipedia_info.get("url"):
                    source_url = wikipedia_info.get("url")
                elif "carbon" in source:
                    source_url = "https://www.carboninterface.com"
            
            enhanced_evidence.append({
                **evidence_item,
                "sourceUrl": source_url
            })
        
        # Step 4: Compile final result
        from datetime import datetime
        result = {
            "companyName": company_name,
            "industry": industry,
            "turnover": turnover,
            "assessmentTimestamp": datetime.utcnow().isoformat(),
            "disclaimer": "This output is generated for informational and pre-audit screening purposes only and does not constitute legal advice, certification, or a determination of regulatory compliance. All findings are preliminary and require professional review by qualified experts.",
            "csrdGaps": analysis.get("csrdGaps", {}),
            "greenwashing": analysis.get("greenwashing", {}),
            "regulatoryExposureIndicator": analysis.get("regulatoryExposureIndicator", {}),
            "evidenceLocker": enhanced_evidence,
            "remediationPlan": analysis.get("remediationPlan", []),
            "externalData": {
                "newsCount": len(news_articles),
                "carbonBenchmark": carbon_benchmark,
                "wikipediaAvailable": bool(wikipedia_info.get("summary")),
                "wikipediaUrl": wikipedia_info.get("url", ""),
                "note": "External data (news, Wikipedia, benchmarks) is provided as contextual information and reputational or consistency signals only. It does not constitute factual proof or legal evidence."
            }
        }
        return result

