import { CheckCircle, XCircle, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import { useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import { useTranslation } from 'react-i18next'

const ESRSDetailedChecklist = forwardRef(({ csrdGaps }, ref) => {
  const { t } = useTranslation()
  const [expandedSections, setExpandedSections] = useState({})

  const toDisplayText = (value) => {
    if (value == null) return ''
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return String(value)
    }
    if (Array.isArray(value)) {
      return value.map((v) => toDisplayText(v)).filter(Boolean).join(', ')
    }
    if (typeof value === 'object') {
      const preferred = [value.title, value.issue, value.details, value.area, value.missing, value.reason]
      const text = preferred.map((v) => toDisplayText(v)).find((v) => v && v.trim())
      if (text) return text
      try {
        return JSON.stringify(value)
      } catch {
        return ''
      }
    }
    return ''
  }

  const normalizeList = (listLike) => {
    if (!Array.isArray(listLike)) return []
    return listLike
      .map((item) => toDisplayText(item))
      .map((s) => s.trim())
      .filter(Boolean)
  }

  // Expose method to expand all sections
  useImperativeHandle(ref, () => ({
    expandAll: () => {
      const allKeys = ['esrs1', 'esrs2', 'e1', 'e2', 'e3', 'e4', 'e5', 's1', 's2', 's3', 's4', 'g1']
      const allExpanded = {}
      allKeys.forEach(key => {
        allExpanded[key] = true
      })
      setExpandedSections(allExpanded)
    }
  }))

  const toggleSection = (key) => {
    setExpandedSections(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const getStatus = (data) => {
    if (!data) return { found: false, missing: [] }
    return {
      found: data.found || false,
      missing: normalizeList(data.missing || [])
    }
  }

  const getPresenceState = (value) => {
    if (value === true) return 'found'
    if (value === false) return 'missing'
    return 'unknown'
  }

  const PresenceIcon = ({ state }) => {
    if (state === 'found') return <CheckCircle className="w-4 h-4 text-emerald-600" />
    if (state === 'missing') return <XCircle className="w-4 h-4 text-red-600" />
    return <AlertTriangle className="w-4 h-4 text-amber-600" />
  }

  const esrsSections = [
    { key: 'esrs1', titleKey: 'esrsChecklist.esrs1Title', icon: '📋', itemKeys: ['generalRequirements', 'reportingPeriod', 'scopeOfConsolidation'], data: csrdGaps?.esrs1 },
    { key: 'esrs2', titleKey: 'esrsChecklist.esrs2Title', icon: '📊', itemKeys: ['governance', 'strategy', 'impactRiskOpportunity', 'metricsTargets'], data: csrdGaps?.esrs2 },
    { key: 'e1', titleKey: 'esrsChecklist.e1Title', icon: '🌡️', itemKeys: ['transitionPlan', 'adaptationPlan', 'energyConsumption', 'renewableEnergy'], data: csrdGaps?.e1_climate },
    { key: 'e2', titleKey: 'esrsChecklist.e2Title', icon: '☁️', itemKeys: ['airEmissions', 'waterEmissions', 'waste'], data: csrdGaps?.e2_pollution },
    { key: 'e3', titleKey: 'esrsChecklist.e3Title', icon: '💧', itemKeys: ['waterConsumption', 'waterWithdrawal', 'waterStress'], data: csrdGaps?.e3_water },
    { key: 'e4', titleKey: 'esrsChecklist.e4Title', icon: '🌿', itemKeys: ['biodiversityImpact', 'protectedAreas', 'restoration'], data: csrdGaps?.e4_biodiversity },
    { key: 'e5', titleKey: 'esrsChecklist.e5Title', icon: '♻️', itemKeys: ['materialUse', 'circularEconomy', 'wasteReduction'], data: csrdGaps?.e5_resources },
    { key: 's1', titleKey: 'esrsChecklist.s1Title', icon: '👥', itemKeys: ['diversity', 'workingConditions', 'training'], data: csrdGaps?.s1_workforce },
    { key: 's2', titleKey: 'esrsChecklist.s2Title', icon: '🔗', itemKeys: ['supplyChain', 'workersRights'], data: csrdGaps?.s2_valuechain },
    { key: 's3', titleKey: 'esrsChecklist.s3Title', icon: '🏘️', itemKeys: ['communityImpact', 'indigenousRights'], data: csrdGaps?.s3_communities },
    { key: 's4', titleKey: 'esrsChecklist.s4Title', icon: '🛒', itemKeys: ['productSafety', 'dataPrivacy', 'marketing'], data: csrdGaps?.s4_consumers },
    { key: 'g1', titleKey: 'esrsChecklist.g1Title', icon: '⚖️', itemKeys: ['boardOversight', 'sustainabilityCommittee', 'policies', 'dueDiligence'], data: csrdGaps?.g1_governance }
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-600" />{t('esrsChecklist.indicated')}</span>
        <span className="inline-flex items-center gap-1.5"><XCircle className="w-4 h-4 text-red-600" />{t('esrsChecklist.requiresReview')}</span>
        <span className="inline-flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-amber-600" />{t('esrsChecklist.notEvaluable')}</span>
      </div>

      {/* Double Materiality Section */}
      {csrdGaps?.doubleMateriality && (
        <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
          <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="text-2xl">🎯</span>
            {t('esrsChecklist.doubleMaterialityAssessment')}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-lg">
              <h5 className="font-medium text-slate-800 mb-2">{t('esrsChecklist.impactMateriality')}</h5>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.impactMateriality?.found ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">{t('esrsChecklist.assessmentFound')}</span>
                </div>
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.impactMateriality?.processDocumented ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">{t('esrsChecklist.processDocumented')}</span>
                </div>
                {csrdGaps.doubleMateriality.impactMateriality?.topicsIdentified?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-600 mb-1">{t('esrsChecklist.topicsIdentified')}</p>
                    <div className="flex flex-wrap gap-1">
                      {csrdGaps.doubleMateriality.impactMateriality.topicsIdentified.map((topic, idx) => (
                        <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {toDisplayText(topic)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 bg-white rounded-lg">
              <h5 className="font-medium text-slate-800 mb-2">{t('esrsChecklist.financialMateriality')}</h5>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.financialMateriality?.found ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">{t('esrsChecklist.assessmentFound')}</span>
                </div>
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.financialMateriality?.processDocumented ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">{t('esrsChecklist.processDocumented')}</span>
                </div>
                {csrdGaps.doubleMateriality.financialMateriality?.risksIdentified?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-600 mb-1">{t('esrsChecklist.risksIdentified')}</p>
                    <div className="flex flex-wrap gap-1">
                      {csrdGaps.doubleMateriality.financialMateriality.risksIdentified.map((risk, idx) => (
                        <span key={idx} className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-xs">
                          {toDisplayText(risk)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          {csrdGaps.doubleMateriality.details && (
            <p className="text-sm text-slate-600 mt-4">{csrdGaps.doubleMateriality.details}</p>
          )}
        </div>
      )}

      {/* Emissions with Quantitative Data */}
      <div className="space-y-3">
        <h4 className="font-semibold text-slate-900 mb-3">{t('esrsChecklist.greenhouseGasEmissions')}</h4>
        {['scope1', 'scope2', 'scope3'].map((scope) => {
          const data = csrdGaps?.[scope]
          if (!data) return null
          return (
            <div key={scope} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 mt-1">
                  {data.found ? (
                    <CheckCircle className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="font-medium text-slate-900">
                      {scope === 'scope1' ? t('esrsChecklist.scope1') : scope === 'scope2' ? t('esrsChecklist.scope2') : t('esrsChecklist.scope3')}
                    </h5>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      data.found ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {data.found ? t('esrsChecklist.indicated') : t('esrsChecklist.requiresReview')}
                    </span>
                  </div>
                  {data.details && (
                    <p className="text-sm text-slate-600 mb-3">{data.details}</p>
                  )}
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <div className="flex items-center gap-2">
                      <PresenceIcon state={getPresenceState(data.quantitativeData)} />
                      <span className="text-xs text-slate-700">{t('esrsChecklist.quantitativeData')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PresenceIcon state={getPresenceState(data.baseline)} />
                      <span className="text-xs text-slate-700">{t('esrsChecklist.baseline')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PresenceIcon state={getPresenceState(data.targets)} />
                      <span className="text-xs text-slate-700">{t('esrsChecklist.targets')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* ESRS Standards Sections */}
      <div className="space-y-3">
        <h4 className="font-semibold text-slate-900 mb-3">{t('esrsChecklist.esrsStandardsCompliance')}</h4>
        {esrsSections.map((section) => {
          const status = getStatus(section.data)
          const isExpanded = expandedSections[section.key]
          
          return (
            <div key={section.key} className="border border-slate-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleSection(section.key)}
                className="w-full p-4 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{section.icon}</span>
                  <h5 className="font-medium text-slate-900 text-left">{t(section.titleKey)}</h5>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    status.found ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {status.found ? t('esrsChecklist.indicated') : t('esrsChecklist.requiresReview')}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-500" />
                  )}
                </div>
              </button>
              
              {isExpanded && (
                <div className="p-4 bg-white space-y-3">
                    {section.itemKeys.map((itemKey) => {
                      const itemValue = section.data?.[itemKey]
                      const itemState = getPresenceState(itemValue)
                    return (
                      <div key={itemKey} className="flex items-center justify-between p-3 bg-slate-50 rounded">
                        <span className="text-sm text-slate-700">{t(`esrsChecklist.${itemKey}`)}</span>
                          {itemState === 'found' ? (
                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                          ) : itemState === 'missing' ? (
                            <XCircle className="w-5 h-5 text-red-600" />
                          ) : (
                            <AlertTriangle className="w-5 h-5 text-amber-600" />
                          )}
                      </div>
                    )
                  })}
                  {status.missing.length > 0 && (
                    <div className="mt-3 p-3 bg-red-50 rounded border border-red-200">
                      <p className="text-sm font-medium text-red-800 mb-2">{t('esrsChecklist.missingRequirements')}</p>
                      <ul className="space-y-1">
                        {status.missing.map((item, idx) => (
                          <li key={idx} className="text-sm text-red-700 flex items-start gap-2">
                            <span className="text-red-500 mt-1">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Quantitative Data Requirements */}
      {csrdGaps?.quantitativeData && (
        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
          <h4 className="font-semibold text-slate-900 mb-3">{t('esrsChecklist.quantitativeDataRequirements')}</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.baselines ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">{t('esrsChecklist.baselines')}</span>
            </div>
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.targets ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">{t('esrsChecklist.targets')}</span>
            </div>
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.trends ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">{t('esrsChecklist.trends')}</span>
            </div>
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.methodologies ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">{t('esrsChecklist.methodologies')}</span>
            </div>
          </div>
          {normalizeList(csrdGaps.quantitativeData.missing).length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium text-red-800 mb-2">{t('esrsChecklist.missingQuantitativeData')}</p>
              <ul className="space-y-1">
                {normalizeList(csrdGaps.quantitativeData.missing).map((item, idx) => (
                  <li key={idx} className="text-sm text-red-700 flex items-start gap-2">
                    <span className="text-red-500 mt-1">•</span>
                    <span>{toDisplayText(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
})

ESRSDetailedChecklist.displayName = 'ESRSDetailedChecklist'

export default ESRSDetailedChecklist



