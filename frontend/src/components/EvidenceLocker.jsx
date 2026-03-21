import { AlertTriangle, CheckCircle, HelpCircle, ExternalLink, Newspaper, Globe, BarChart3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function EvidenceLocker({ evidence }) {
  const { t } = useTranslation()

  // Handle both null/undefined and empty data
  if (!evidence) {
    return (
      <div className="text-center py-8 text-slate-600">
        <p>{t('evidenceLocker.noContext')}</p>
      </div>
    )
  }

  // If evidence is an array (legacy format), render array format
  if (Array.isArray(evidence)) {
    if (evidence.length === 0) {
      return (
        <div className="text-center py-8 text-slate-600">
          <p>{t('evidenceLocker.noContext')}</p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {evidence.map((item, index) => (
          <EvidenceItem key={index} item={item} />
        ))}
      </div>
    )
  }

  // Evidence is an object with { newsArticles, wikipedia, carbonBenchmark }
  const newsArticles = evidence.newsArticles || []
  const wikipedia = evidence.wikipedia || {}
  const carbonBenchmark = evidence.carbonBenchmark || {}

  const hasNews = newsArticles.length > 0
  const hasWiki = wikipedia.summary || wikipedia.url
  const hasBenchmark = carbonBenchmark.sector_average != null

  if (!hasNews && !hasWiki && !hasBenchmark) {
    return (
      <div className="text-center py-8 text-slate-600">
        <p>{t('evidenceLocker.noContext')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* News Articles Section */}
      {hasNews && (
        <div className="p-5 rounded-lg border-2 border-blue-200 bg-blue-50">
          <div className="flex items-center gap-2 mb-4">
            <Newspaper className="w-5 h-5 text-blue-600" />
            <h4 className="font-semibold text-slate-900">{t('evidenceLocker.recentNews')}</h4>
            <span className="ml-auto px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {newsArticles.length} {newsArticles.length === 1 ? t('evidenceLocker.articlesFound') : t('evidenceLocker.articlesFound_other')}
            </span>
          </div>
          <div className="space-y-3">
            {newsArticles.map((article, idx) => (
              <div key={idx} className="p-4 bg-white rounded-lg border border-slate-200">
                <h5 className="font-medium text-slate-800 mb-1">
                  {article.title || 'Untitled Article'}
                </h5>
                {article.description && (
                  <p className="text-sm text-slate-600 mb-2">{article.description}</p>
                )}
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  {article.source?.name && (
                    <span>Source: {article.source.name}</span>
                  )}
                  {article.publishedAt && (
                    <span>{new Date(article.publishedAt).toLocaleDateString()}</span>
                  )}
                  {article.url && (
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-medium"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Read More
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Wikipedia Section */}
      {hasWiki && (
        <div className="p-5 rounded-lg border-2 border-indigo-200 bg-indigo-50">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5 text-indigo-600" />
            <h4 className="font-semibold text-slate-900">Wikipedia Summary</h4>
          </div>
          <div className="p-4 bg-white rounded-lg border border-slate-200">
            {wikipedia.summary && (
              <p className="text-sm text-slate-700 mb-3">{wikipedia.summary}</p>
            )}
            {wikipedia.url && (
              <a
                href={wikipedia.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium"
              >
                <ExternalLink className="w-3 h-3" />
                View Full Wikipedia Page
              </a>
            )}
          </div>
        </div>
      )}

      {/* Carbon Benchmark Section */}
      {hasBenchmark && (
        <div className="p-5 rounded-lg border-2 border-emerald-200 bg-emerald-50">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            <h4 className="font-semibold text-slate-900">Carbon Benchmark</h4>
          </div>
          <div className="p-4 bg-white rounded-lg border border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Sector Average</p>
                <p className="text-lg font-bold text-slate-900">
                  {carbonBenchmark.sector_average} {carbonBenchmark.unit || 'tCO2e'}
                </p>
              </div>
              {carbonBenchmark.industry && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">Industry</p>
                  <p className="text-sm text-slate-700">{carbonBenchmark.industry}</p>
                </div>
              )}
              {carbonBenchmark.source && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">Data Source</p>
                  <p className="text-sm text-slate-700">{carbonBenchmark.source}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Sub-component for legacy array-based evidence items
function EvidenceItem({ item }) {
  const getVerdictIcon = (verdict) => {
    const verdictUpper = verdict?.toUpperCase()
    if (verdictUpper === 'POTENTIAL_INCONSISTENCY' || verdictUpper?.includes('INCONSISTENCY')) {
      return <AlertTriangle className="w-5 h-5 text-red-600" />
    } else if (verdictUpper === 'CONSISTENT_WITH' || verdictUpper?.includes('CONSISTENT')) {
      return <CheckCircle className="w-5 h-5 text-emerald-600" />
    } else {
      return <HelpCircle className="w-5 h-5 text-yellow-600" />
    }
  }

  const getVerdictColor = (verdict) => {
    const verdictUpper = verdict?.toUpperCase()
    if (verdictUpper === 'POTENTIAL_INCONSISTENCY' || verdictUpper?.includes('INCONSISTENCY')) {
      return 'border-red-200 bg-red-50'
    } else if (verdictUpper === 'CONSISTENT_WITH' || verdictUpper?.includes('CONSISTENT')) {
      return 'border-emerald-200 bg-emerald-50'
    } else {
      return 'border-yellow-200 bg-yellow-50'
    }
  }

  const formatVerdictLabel = (verdict) => {
    const verdictUpper = verdict?.toUpperCase()
    if (verdictUpper === 'POTENTIAL_INCONSISTENCY' || verdictUpper?.includes('INCONSISTENCY')) {
      return 'POTENTIAL INCONSISTENCY'
    } else if (verdictUpper === 'CONSISTENT_WITH' || verdictUpper?.includes('CONSISTENT')) {
      return 'CONSISTENT WITH'
    } else {
      return 'REQUIRES FURTHER REVIEW'
    }
  }

  return (
    <div className={`p-6 rounded-lg border-2 ${getVerdictColor(item.verdict)}`}>
      <div className="flex items-start gap-3 mb-4">
        {getVerdictIcon(item.verdict)}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                item.verdict?.toUpperCase() === 'POTENTIAL_INCONSISTENCY' || item.verdict?.toUpperCase()?.includes('INCONSISTENCY')
                  ? 'bg-red-100 text-red-800'
                  : item.verdict?.toUpperCase() === 'CONSISTENT_WITH' || item.verdict?.toUpperCase()?.includes('CONSISTENT')
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {formatVerdictLabel(item.verdict)}
            </span>
            <span className="text-xs text-slate-500">
              Source: {item.source || 'Unknown'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-white rounded-lg border border-slate-200">
          <h5 className="font-semibold text-slate-800 mb-2 text-sm">
            Corporate Claim
          </h5>
          <p className="text-sm text-slate-700 italic">
            &ldquo;{item.corporateClaim || 'N/A'}&rdquo;
          </p>
        </div>
        <div className="p-4 bg-white rounded-lg border border-slate-200">
          <h5 className="font-semibold text-slate-800 mb-2 text-sm">
            External Context Signal
          </h5>
          <p className="text-sm text-slate-700 mb-2">
            {item.externalFact || 'No external context data available'}
          </p>
          {item.sourceUrl && (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
            >
              <ExternalLink className="w-3 h-3" />
              View Source
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
