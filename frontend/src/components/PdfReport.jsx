import { useLayoutEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Shield, AlertTriangle, CheckCircle, FileText } from 'lucide-react'
import SanctionRiskGauge from './SanctionRiskGauge'
import ESRSDetailedChecklist from './ESRSDetailedChecklist'
import EvidenceLocker from './EvidenceLocker'
import FineEstimator from './FineEstimator'
import RemediationItem from './RemediationItem'

export default function PdfReport({ auditData, companyInfo }) {
  const { t } = useTranslation()
  const esrsChecklistRef = useRef(null)

  const safeAuditData = useMemo(() => {
    if (!auditData) return null
    return {
      ...auditData,
      regulatoryExposureIndicator: auditData.regulatoryExposureIndicator || {
        confidenceIndicator: 0.5,
        level: 'medium',
        usingDefaults: true,
      },
      greenwashing: auditData.greenwashing || {
        greenwashingRiskSignalsDetected: false,
        vagueTerms: [],
        claims: []
      },
      csrdGaps: auditData.csrdGaps || {},
      remediationPlan: auditData.remediationPlan || [],
      evidenceLocker: auditData.evidenceLocker || {
        newsArticles: [],
        wikipedia: {},
        carbonBenchmark: {}
      }
    }
  }, [auditData])

  useLayoutEffect(() => {
    const expand = () => esrsChecklistRef.current?.expandAll?.()
    expand()
    const raf = requestAnimationFrame(expand)
    const t1 = setTimeout(expand, 50)
    const t2 = setTimeout(expand, 350)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  if (!safeAuditData) return null

  const riskLevel = safeAuditData.regulatoryExposureIndicator?.level || 'medium'
  const greenwashingDetected = !!safeAuditData.greenwashing?.greenwashingRiskSignalsDetected
  const remediationCount = safeAuditData.remediationPlan?.length || 0

  const getRiskColor = (level) => {
    switch (level) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200'
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'low': return 'text-emerald-600 bg-emerald-50 border-emerald-200'
      default: return 'text-slate-600 bg-slate-50 border-slate-200'
    }
  }

  return (
    <div className="pdf-report min-h-screen bg-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header (similar to dashboard) */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900 mb-1">
            {t('dashboard.preliminaryAssessment')}
          </h1>
          <p className="text-slate-500">
            {safeAuditData.companyName || companyInfo?.companyName || '—'}
          </p>
        </div>

        {/* Disclaimer (same copy as site) */}
        <div className="mb-6 p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-xs text-amber-800 leading-relaxed">
            {t('dashboard.disclaimer')}
          </p>
        </div>

        {/* Regulatory Exposure */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-600" />
              {t('dashboard.regulatoryExposureIndicator')}
            </h2>
            <div className={`px-4 py-1.5 rounded-lg border-2 font-semibold text-sm ${getRiskColor(riskLevel)}`}>
              {t(`dashboard.riskExposure.${riskLevel}`, { defaultValue: riskLevel })}{' '}
              {t('dashboard.exposure')}
            </div>
          </div>
          <SanctionRiskGauge riskData={safeAuditData.regulatoryExposureIndicator} />
        </div>

        {/* Fine + Greenwashing */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="card">
            <FineEstimator
              turnover={safeAuditData.turnover || companyInfo?.turnover || 0}
              riskData={safeAuditData.regulatoryExposureIndicator}
            />
          </div>
          <div className="card">
            <h3 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
              {greenwashingDetected ? (
                <AlertTriangle className="w-5 h-5 text-red-600" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              )}
              {t('dashboard.greenwashingRiskSignals')}
            </h3>
            {greenwashingDetected ? (
              <div className="space-y-3">
                <p className="text-red-700 font-medium text-sm">
                  ⚠️ {t('dashboard.potentialClaimsIdentified')}
                </p>
                {safeAuditData.greenwashing.vagueTerms?.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-2">{t('dashboard.problematicTerms')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {safeAuditData.greenwashing.vagueTerms.map((term, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          {term}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {safeAuditData.greenwashing.claims?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-slate-700 mb-2">{t('dashboard.specificClaims')}</p>
                    <div className="space-y-2">
                      {safeAuditData.greenwashing.claims.slice(0, 8).map((claim, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <p className="text-[10px] font-semibold text-red-600 uppercase tracking-wider mb-0.5">{t('dashboard.claimFromDoc')}</p>
                          <p className="text-sm text-slate-800 font-medium italic">"{claim.claim}"</p>
                          <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider mt-2 mb-0.5">{t('dashboard.claimProblem')}</p>
                          <p className="text-xs text-slate-600">{claim.issue}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
                <p className="text-emerald-800 text-sm font-medium">
                  {t('dashboard.noGreenwashingSignals')}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ESRS Detailed Checklist */}
        <div className="card mb-6">
          <h3 className="text-xl font-semibold text-slate-800 mb-1">
            {t('dashboard.esrsChecklist')}
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            {t('dashboard.esrsChecklistDesc')}
          </p>
          <ESRSDetailedChecklist ref={esrsChecklistRef} csrdGaps={safeAuditData.csrdGaps} />
        </div>

        {/* Evidence Locker */}
        <div className="card mb-6">
          <h3 className="text-xl font-semibold text-slate-800 mb-1">
            {t('dashboard.externalContextSignals')}
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            {t('dashboard.externalContextDesc')}
          </p>
          <EvidenceLocker evidence={safeAuditData.evidenceLocker} />
        </div>

        {/* Remediation (always included) */}
        <div className="card">
          <div className="flex items-center justify-between mb-6 gap-4">
            <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              {t('dashboard.correctionList')}
            </h2>
            {remediationCount > 0 && (
              <span className="text-sm text-slate-500">
                {remediationCount} {t('dashboard.itemsToReview')}
              </span>
            )}
          </div>

          {remediationCount > 0 ? (
            <div className="space-y-4">
              {safeAuditData.remediationPlan.map((item, index) => (
                <div key={index}>
                  <RemediationItem item={item} index={index + 1} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
              <p className="text-lg text-slate-700 font-medium">
                {t('dashboard.noRemediationItems')}
              </p>
              <p className="text-slate-500 mt-2 text-sm">
                {t('dashboard.noRemediationDesc')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

