import { CheckCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { useState, useEffect, useImperativeHandle, forwardRef } from 'react'

const ESRSDetailedChecklist = forwardRef(({ csrdGaps }, ref) => {
  const [expandedSections, setExpandedSections] = useState({})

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
      missing: data.missing || []
    }
  }

  const esrsSections = [
    {
      key: 'esrs1',
      title: 'ESRS 1 - General Requirements',
      icon: '📋',
      items: [
        { key: 'generalRequirements', label: 'General Requirements' },
        { key: 'reportingPeriod', label: 'Reporting Period' },
        { key: 'scopeOfConsolidation', label: 'Scope of Consolidation' }
      ],
      data: csrdGaps?.esrs1
    },
    {
      key: 'esrs2',
      title: 'ESRS 2 - General Disclosures',
      icon: '📊',
      items: [
        { key: 'governance', label: 'Governance' },
        { key: 'strategy', label: 'Strategy' },
        { key: 'impactRiskOpportunity', label: 'Impact, Risk & Opportunity' },
        { key: 'metricsTargets', label: 'Metrics & Targets' }
      ],
      data: csrdGaps?.esrs2
    },
    {
      key: 'e1',
      title: 'ESRS E1 - Climate Change',
      icon: '🌡️',
      items: [
        { key: 'transitionPlan', label: 'Transition Plan' },
        { key: 'adaptationPlan', label: 'Adaptation Plan' },
        { key: 'energyConsumption', label: 'Energy Consumption' },
        { key: 'renewableEnergy', label: 'Renewable Energy' }
      ],
      data: csrdGaps?.e1_climate
    },
    {
      key: 'e2',
      title: 'ESRS E2 - Pollution',
      icon: '☁️',
      items: [
        { key: 'airEmissions', label: 'Air Emissions' },
        { key: 'waterEmissions', label: 'Water Emissions' },
        { key: 'waste', label: 'Waste Management' }
      ],
      data: csrdGaps?.e2_pollution
    },
    {
      key: 'e3',
      title: 'ESRS E3 - Water & Marine Resources',
      icon: '💧',
      items: [
        { key: 'waterConsumption', label: 'Water Consumption' },
        { key: 'waterWithdrawal', label: 'Water Withdrawal' },
        { key: 'waterStress', label: 'Water Stress Areas' }
      ],
      data: csrdGaps?.e3_water
    },
    {
      key: 'e4',
      title: 'ESRS E4 - Biodiversity & Ecosystems',
      icon: '🌿',
      items: [
        { key: 'biodiversityImpact', label: 'Biodiversity Impact' },
        { key: 'protectedAreas', label: 'Protected Areas' },
        { key: 'restoration', label: 'Restoration Activities' }
      ],
      data: csrdGaps?.e4_biodiversity
    },
    {
      key: 'e5',
      title: 'ESRS E5 - Resource Use & Circular Economy',
      icon: '♻️',
      items: [
        { key: 'materialUse', label: 'Material Use' },
        { key: 'circularEconomy', label: 'Circular Economy Practices' },
        { key: 'wasteReduction', label: 'Waste Reduction' }
      ],
      data: csrdGaps?.e5_resources
    },
    {
      key: 's1',
      title: 'ESRS S1 - Own Workforce',
      icon: '👥',
      items: [
        { key: 'diversity', label: 'Diversity & Inclusion' },
        { key: 'workingConditions', label: 'Working Conditions' },
        { key: 'training', label: 'Training & Development' }
      ],
      data: csrdGaps?.s1_workforce
    },
    {
      key: 's2',
      title: 'ESRS S2 - Workers in Value Chain',
      icon: '🔗',
      items: [
        { key: 'supplyChain', label: 'Supply Chain Workers' },
        { key: 'workersRights', label: 'Workers Rights' }
      ],
      data: csrdGaps?.s2_valuechain
    },
    {
      key: 's3',
      title: 'ESRS S3 - Affected Communities',
      icon: '🏘️',
      items: [
        { key: 'communityImpact', label: 'Community Impact' },
        { key: 'indigenousRights', label: 'Indigenous Rights' }
      ],
      data: csrdGaps?.s3_communities
    },
    {
      key: 's4',
      title: 'ESRS S4 - Consumers & End-Users',
      icon: '🛒',
      items: [
        { key: 'productSafety', label: 'Product Safety' },
        { key: 'dataPrivacy', label: 'Data Privacy' },
        { key: 'marketing', label: 'Marketing Practices' }
      ],
      data: csrdGaps?.s4_consumers
    },
    {
      key: 'g1',
      title: 'ESRS G1 - Business Conduct',
      icon: '⚖️',
      items: [
        { key: 'boardOversight', label: 'Board Oversight' },
        { key: 'sustainabilityCommittee', label: 'Sustainability Committee' },
        { key: 'policies', label: 'Policies & Procedures' },
        { key: 'dueDiligence', label: 'Due Diligence Process' }
      ],
      data: csrdGaps?.g1_governance
    }
  ]

  return (
    <div className="space-y-4">
      {/* Double Materiality Section */}
      {csrdGaps?.doubleMateriality && (
        <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
          <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="text-2xl">🎯</span>
            Double Materiality Assessment
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-lg">
              <h5 className="font-medium text-slate-800 mb-2">Impact Materiality</h5>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.impactMateriality?.found ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">Assessment Found</span>
                </div>
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.impactMateriality?.processDocumented ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">Process Documented</span>
                </div>
                {csrdGaps.doubleMateriality.impactMateriality?.topicsIdentified?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-600 mb-1">Topics Identified:</p>
                    <div className="flex flex-wrap gap-1">
                      {csrdGaps.doubleMateriality.impactMateriality.topicsIdentified.map((topic, idx) => (
                        <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 bg-white rounded-lg">
              <h5 className="font-medium text-slate-800 mb-2">Financial Materiality</h5>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.financialMateriality?.found ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">Assessment Found</span>
                </div>
                <div className="flex items-center gap-2">
                  {csrdGaps.doubleMateriality.financialMateriality?.processDocumented ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-slate-700">Process Documented</span>
                </div>
                {csrdGaps.doubleMateriality.financialMateriality?.risksIdentified?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-600 mb-1">Risks Identified:</p>
                    <div className="flex flex-wrap gap-1">
                      {csrdGaps.doubleMateriality.financialMateriality.risksIdentified.map((risk, idx) => (
                        <span key={idx} className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-xs">
                          {risk}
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
        <h4 className="font-semibold text-slate-900 mb-3">Greenhouse Gas Emissions</h4>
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
                      {scope === 'scope1' ? 'Scope 1 (Direct)' : scope === 'scope2' ? 'Scope 2 (Indirect - Energy)' : 'Scope 3 (Value Chain)'}
                    </h5>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      data.found ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {data.found ? 'INDICATED' : 'POTENTIAL GAP'}
                    </span>
                  </div>
                  {data.details && (
                    <p className="text-sm text-slate-600 mb-3">{data.details}</p>
                  )}
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <div className="flex items-center gap-2">
                      {data.quantitativeData ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600" />
                      )}
                      <span className="text-xs text-slate-700">Quantitative Data</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {data.baseline ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600" />
                      )}
                      <span className="text-xs text-slate-700">Baseline</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {data.targets ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600" />
                      )}
                      <span className="text-xs text-slate-700">Targets</span>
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
        <h4 className="font-semibold text-slate-900 mb-3">ESRS Standards Compliance</h4>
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
                  <h5 className="font-medium text-slate-900 text-left">{section.title}</h5>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    status.found ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {status.found ? 'INDICATED' : 'REQUIRES REVIEW'}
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
                  {section.items.map((item) => {
                    const itemFound = section.data?.[item.key]
                    return (
                      <div key={item.key} className="flex items-center justify-between p-3 bg-slate-50 rounded">
                        <span className="text-sm text-slate-700">{item.label}</span>
                        {itemFound ? (
                          <CheckCircle className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600" />
                        )}
                      </div>
                    )
                  })}
                  {status.missing.length > 0 && (
                    <div className="mt-3 p-3 bg-red-50 rounded border border-red-200">
                      <p className="text-sm font-medium text-red-800 mb-2">Missing Requirements:</p>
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
          <h4 className="font-semibold text-slate-900 mb-3">Quantitative Data Requirements</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.baselines ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">Baselines</span>
            </div>
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.targets ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">Targets</span>
            </div>
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.trends ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">Trends (3+ years)</span>
            </div>
            <div className="flex items-center gap-2">
              {csrdGaps.quantitativeData.methodologies ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm text-slate-700">Methodologies</span>
            </div>
          </div>
          {csrdGaps.quantitativeData.missing?.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium text-red-800 mb-2">Missing Quantitative Data:</p>
              <ul className="space-y-1">
                {csrdGaps.quantitativeData.missing.map((item, idx) => (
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
})

ESRSDetailedChecklist.displayName = 'ESRSDetailedChecklist'

export default ESRSDetailedChecklist



