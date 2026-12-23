import { ExternalLink, Scale } from 'lucide-react'
import { Disclaimer, Empty, SectionTitle, UnverifiedQuote } from './ui.jsx'

const VERDICT = {
  POTENTIAL_INCONSISTENCY: { label: 'Potential inconsistency', variant: 'danger' },
  CONSISTENT_WITH: { label: 'Consistent with', variant: 'success' },
  REQUIRES_FURTHER_REVIEW: { label: 'Requires further review', variant: 'warning' },
}
const SOURCE_LABEL = { news: 'News', wikipedia: 'Wikipedia', carbon_benchmark: 'Carbon benchmark' }

function Sources({ sources }) {
  const { news_articles: news = [], wikipedia = {}, carbon_benchmark: carbon = {} } = sources || {}
  return (
    <div className="row g-3">
      <div className="col-md-4">
        <div className="card h-100"><div className="card-body">
          <h6 className="card-title">News (NewsAPI)</h6>
          {news.length ? (
            <ul className="list-unstyled small mb-0">
              {news.map((a, i) => (
                <li key={i} className="mb-2">
                  <a href={a.url} target="_blank" rel="noreferrer">{a.title}</a>
                  <div className="text-body-secondary">{a.source} · {a.publishedAt?.slice(0, 10)}</div>
                </li>
              ))}
            </ul>
          ) : <Empty>No articles (or NEWS_API_KEY not set).</Empty>}
        </div></div>
      </div>
      <div className="col-md-4">
        <div className="card h-100"><div className="card-body">
          <h6 className="card-title">Wikipedia</h6>
          {wikipedia.summary ? (
            <>
              <p className="card-text small">{wikipedia.summary}</p>
              {wikipedia.url && <a href={wikipedia.url} target="_blank" rel="noreferrer" className="small">Open page</a>}
            </>
          ) : <Empty>No page found for this company name.</Empty>}
        </div></div>
      </div>
      <div className="col-md-4">
        <div className="card h-100"><div className="card-body">
          <h6 className="card-title">Carbon benchmark</h6>
          {carbon.sector_average ? (
            <>
              <p className="card-text mb-1">~{carbon.sector_average} {carbon.unit}</p>
              <p className="small text-body-secondary mb-2">{carbon.industry} · {carbon.source}</p>
              {carbon.grid_factor
                ? <p className="small mb-0">Grid factor: {carbon.grid_factor.value} {carbon.grid_factor.unit} (Carbon Interface)</p>
                : <Empty>Carbon Interface: {carbon.error ? 'request failed' : 'CARBON_INTERFACE_API_KEY not set'}</Empty>}
            </>
          ) : <Empty>Not available.</Empty>}
        </div></div>
      </div>
    </div>
  )
}

export default function EvidenceLocker({ items, sources }) {
  return (
    <div>
      <SectionTitle icon={Scale}>Evidence Locker</SectionTitle>
      {items.length ? items.map((it, i) => {
        const v = VERDICT[it.verdict]
        return (
          <div key={i} className="card mb-3">
            <div className="card-header d-flex flex-wrap align-items-center gap-2">
              <span className={`badge text-bg-${v.variant}`}>{v.label}</span>
              <small className="text-body-secondary">source: {SOURCE_LABEL[it.source] || it.source}</small>
              {!it.verified && <UnverifiedQuote />}
            </div>
            <div className="card-body row">
              <div className="col-md-6">
                <h6 className="text-body-secondary small text-uppercase">Corporate claim</h6>
                <p className="fst-italic mb-md-0">“{it.corporateClaim}”</p>
              </div>
              <div className="col-md-6">
                <h6 className="text-body-secondary small text-uppercase">External contextual signal</h6>
                <p className="mb-1">{it.externalFact}</p>
                {it.sourceUrl && (
                  <a href={it.sourceUrl} target="_blank" rel="noreferrer" className="small">
                    <ExternalLink size={12} /> source
                  </a>
                )}
              </div>
            </div>
          </div>
        )
      }) : <div className="mb-3"><Empty>No claim could be meaningfully compared with the external sources.</Empty></div>}

      <h6 className="mt-4">External sources used</h6>
      <div className="mb-3"><Sources sources={sources} /></div>
      <Disclaimer>External data is contextual only: it is used for consistency checks and does not constitute proof or a legal determination.</Disclaimer>
    </div>
  )
}
