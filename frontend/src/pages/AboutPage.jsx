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
            Protecting companies from EU sanctions through AI-powered compliance analysis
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
              AI Greenwashing Risk Scanner is a B2B SaaS platform designed to help companies 
              comply with EU regulations, specifically the Corporate Sustainability Reporting 
              Directive (CSRD) and the Green Claims Directive 2026. Our AI-powered compliance 
              shield analyzes sustainability reports to identify potential greenwashing risks 
              and regulatory gaps before they result in costly sanctions.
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
                  <h3 className="font-semibold text-slate-800 mb-1">Greenwashing Detection</h3>
                  <p className="text-sm text-slate-600">
                    AI-powered analysis to identify vague claims, missing LCA proof, and 
                    unsubstantiated environmental statements.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-slate-800 mb-1">Sanction Risk Assessment</h3>
                  <p className="text-sm text-slate-600">
                    Calculate potential fines up to 5% of annual turnover based on CSRD Article 51 
                    compliance gaps.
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
                <li><strong>Article 51 CSRD:</strong> Sanction risk assessment based on potential fines up to 5% of annual turnover</li>
              </ul>
            </div>
          </div>

          {/* Disclaimer Card */}
          <div className="card bg-slate-50 border-slate-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-3">Important Disclaimer</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              This is a Proof of Concept (PoC) platform. While our AI analysis provides valuable 
              insights, it should not replace professional legal or compliance advice. Always consult 
              with qualified compliance experts before making regulatory decisions. The platform 
              serves as a risk assessment tool to identify potential issues early in the reporting 
              process.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

