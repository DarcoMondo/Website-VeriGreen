import { ExternalLink, Scale } from 'lucide-react'
import { Disclaimer, Empty, UnverifiedQuote } from './ui.jsx'

const VERDICT = {
  POTENTIAL_INCONSISTENCY: { label: 'Potential inconsistency', cls: 'bg-red-50 text-red-700' },
  CONSISTENT_WITH: { label: 'Consistent with', cls: 'bg-emerald-50 text-emerald-700' },
  REQUIRES_FURTHER_REVIEW: { label: 'Requires further review', cls: 'bg-amber-50 text-amber-700' },
}
const SOURCE_LABEL = { news: 'News', wikipedia: 'Wikipedia', carbon_benchmark: 'Carbon benchmark' }

function Sources({ sources }) {
  const { news_articles: newsArticles = [], wikipedia = {}, carbon_benchmark: carbonBenchmark = {} } = sources || {}
  return (
    <div className="grid md:grid-cols-3 gap-3 text-sm">
      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
        <div className="font-semibold text-slate-900 mb-2">News (NewsAPI)</div>
        {newsArticles.length ? (
          <ul className="space-y-2">
            {newsArticles.map((a, i) => (
              <li key={i}>
                <a href={a.url} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">{a.title}</a>
                <div className="text-xs text-slate-500">{a.source} · {a.publishedAt?.slice(0, 10)}</div>
              </li>
            ))}
          </ul>
        ) : <Empty>No articles (or NEWS_API_KEY not set).</Empty>}
      </div>
      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
        <div className="font-semibold text-slate-900 mb-2">Wikipedia</div>
        {wikipedia.summary ? (
          <>
            <p className="text-slate-600 line-clamp-6">{wikipedia.summary}</p>
            {wikipedia.url && <a href={wikipedia.url} target="_blank" rel="noreferrer" className="text-xs text-emerald-700 hover:underline">Open page</a>}
          </>
        ) : <Empty>No page found for this company name.</Empty>}
      </div>
      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
        <div className="font-semibold text-slate-900 mb-2">Carbon benchmark</div>
        {carbonBenchmark.sector_average ? (
          <>
            <p className="text-slate-700">~{carbonBenchmark.sector_average} {carbonBenchmark.unit}</p>
            <p className="text-xs text-slate-500">{carbonBenchmark.industry} · {carbonBenchmark.source}</p>
            {carbonBenchmark.grid_factor ? (
              <p className="text-xs text-slate-600 mt-2">
                Grid factor: {carbonBenchmark.grid_factor.value} {carbonBenchmark.grid_factor.unit} (Carbon Interface)
              </p>
            ) : (
              <p className="text-xs text-slate-400 mt-2">Carbon Interface: {carbonBenchmark.error ? 'request failed' : 'CARBON_INTERFACE_API_KEY not set'}</p>
            )}
          </>
        ) : <Empty>Not available.</Empty>}
      </div>
    </div>
  )
}

export default function EvidenceLocker({ items, sources }) {
  return (
    <div className="space-y-5">
      <h3 className="section-title"><Scale className="w-5 h-5 text-emerald-600" /> Evidence Locker</h3>
      {items.length ? (
        <div className="space-y-3">
          {items.map((it, i) => {
            const v = VERDICT[it.verdict]
            return (
              <div key={i} className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
                  <span className={`badge ${v.cls}`}>{v.label}</span>
                  <span className="text-xs text-slate-500">source: {SOURCE_LABEL[it.source] || it.source}</span>
                  {!it.verified && <UnverifiedQuote />}
                </div>
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-sm">
                  <div className="p-3">
                    <div className="text-xs font-semibold uppercase text-slate-500 mb-1">Corporate claim</div>
                    <p className="text-slate-800 italic">“{it.corporateClaim}”</p>
                  </div>
                  <div className="p-3">
                    <div className="text-xs font-semibold uppercase text-slate-500 mb-1">External contextual signal</div>
                    <p className="text-slate-700">{it.externalFact}</p>
                    {it.sourceUrl && (
                      <a href={it.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline mt-1">
                        <ExternalLink className="w-3 h-3" /> source
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : <Empty>No claim could be meaningfully compared with the external sources.</Empty>}

      <div>
        <div className="text-xs font-semibold uppercase text-slate-500 mb-2">External sources used</div>
        <Sources sources={sources} />
      </div>
      <Disclaimer>External data is contextual only: it is used for consistency checks and does not constitute proof or a legal determination.</Disclaimer>
    </div>
  )
}
