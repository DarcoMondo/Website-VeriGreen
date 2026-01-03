import { Shield, Target, FileText, AlertCircle } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Shield className="w-10 h-10 text-emerald-600" />
            About AI Greenwashing Risk Scanner
          </h1>
          <p className="text-lg text-slate-600">
            AI-assisted CSRD & Greenwashing Risk Pre-Audit Tool - Early-warning and quality screening system
          </p>
        </div>

        <div className="space-y-6">
          {/* Mission Card */}
          <div className="card">
            <h2 className="text-2xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Target className="w-6 h-6 text-emerald-600" />
              Our Mission
            </h2>
            <p className="text-slate-700 leading-relaxed">
              AI Greenwashing Risk Scanner is an AI-assisted CSRD & Greenwashing Risk Pre-Audit Tool 
              designed as an early-warning and quality screening system. It helps companies identify 
              potential areas for further review related to EU regulations, specifically the Corporate 
              Sustainability Reporting Directive (CSRD) and the Green Claims Directive 2026. Our 
              AI-powered pre-audit tool analyzes sustainability reports to identify potential risk 
              signals and areas that may require professional review.
            </p>
          </div>

          {/* Features Card */}
          <div className="card">
            <h2 className="text-2xl font-semibold text-slate-800 mb-4">Key Features</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-slate-800 mb-1">CSRD Compliance Analysis</h3>
                  <p className="text-sm text-slate-600">
                    Comprehensive ESRS checklist verification including Scope 1, 2, 3 emissions, 
                    Double Materiality, and mandatory disclosures.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-slate-800 mb-1">Potential Greenwashing Risk Signals</h3>
                  <p className="text-sm text-slate-600">
                    AI-powered preliminary analysis to identify potential vague claims, areas where 
                    LCA proof may be needed, and statements that may require further substantiation.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-slate-800 mb-1">Regulatory Exposure Indicator</h3>
                  <p className="text-sm text-slate-600">
                    Illustrative calculation of theoretical maximum exposure up to 5% of annual turnover 
                    based on CSRD Article 51 risk signals (for pre-audit purposes only).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-slate-800 mb-1">Evidence Locker</h3>
                  <p className="text-sm text-slate-600">
                    Cross-reference corporate claims with external data sources including news, 
                    benchmarks, and historical records.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Technology Card */}
          <div className="card">
            <h2 className="text-2xl font-semibold text-slate-800 mb-4">Technology Stack</h2>
            <div className="space-y-3 text-slate-700">
              <p>
                <strong className="text-slate-900">AI Engine:</strong> Google Gemini 2.0 Flash 
                for advanced natural language processing and compliance analysis
              </p>
              <p>
                <strong className="text-slate-900">Backend:</strong> Python 3.11 with Flask, 
                integrated with Carbon Interface API, NewsAPI, and MediaWiki for comprehensive 
                data validation
              </p>
              <p>
                <strong className="text-slate-900">Frontend:</strong> React with Vite, Tailwind CSS, 
                and modern UI components for an intuitive user experience
              </p>
              <p>
                <strong className="text-slate-900">Security:</strong> AWS Cognito for secure 
                authentication and user management
              </p>
            </div>
          </div>

          {/* Compliance Card */}
          <div className="card bg-emerald-50 border-emerald-200">
            <h2 className="text-2xl font-semibold text-slate-800 mb-4">Regulatory Compliance</h2>
            <div className="space-y-2 text-slate-700">
              <p>
                Our platform is designed to help companies comply with:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li><strong>CSRD (Corporate Sustainability Reporting Directive):</strong> ESRS standards, Double Materiality, and mandatory disclosures</li>
                <li><strong>Green Claims Directive 2026:</strong> Verification of environmental claims with proper LCA and scientific backing</li>
                <li><strong>Article 51 CSRD:</strong> Regulatory exposure indicator showing illustrative maximum exposure up to 5% of annual turnover (pre-audit purposes only)</li>
              </ul>
            </div>
          </div>

          {/* Disclaimer Card */}
          <div className="card bg-slate-50 border-slate-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-3">Important Disclaimer</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              This analysis is generated for informational and pre-audit purposes only. It does not 
              constitute legal advice, certification, or a determination of regulatory compliance. 
              Final assessment must be performed by qualified professionals. This is an AI-assisted 
              early-warning and quality screening system designed to help identify potential areas 
              for further review early in the reporting process.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

