import { Copy, AlertTriangle, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

function priorityLabel(t, priority) {
  const p = (priority || 'medium').toString().toLowerCase()
  return t(`dashboard.remediationPriority.${p}`, { defaultValue: String(priority || '') })
}

function metaLabel(t, key, value) {
  if (!value && value !== 0) return null
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-50 text-slate-700 border border-slate-200">
      {t(key)}: {String(value)}
    </span>
  )
}

export default function RemediationItem({ item, index, forPdf = false, showWorkflow = false, auditId = null }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState({})
  const [expanded, setExpanded] = useState(true)
  const storageKey = auditId ? `verigreen_remediation_status_${auditId}_${index}` : null
  const [status, setStatus] = useState(() => {
    if (!storageKey) return 'todo'
    return localStorage.getItem(storageKey) || 'todo'
  })

  const handleCopy = (text, key) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopied((prev) => ({ ...prev, [key]: true }))
    setTimeout(() => setCopied((prev) => ({ ...prev, [key]: false })), 2000)
  }

  const issue = item.issue || item.title || t('dashboard.remediationItem')
  const rationale = item.rationale || item.description || ''
  const currentText = item.currentText || ''
  const suggestedText = item.suggestedText || ''
  const priority = item.priority || 'medium'
  const esrsStandard = item.esrsStandard || ''
  const impact = item.impact || null
  const effort = item.effort || null
  const owner = item.owner || null
  const dueDays = item.dueDays || null
  const citations = Array.isArray(item.citations) ? item.citations : []

  const getPriorityColor = (p) => {
    switch (p?.toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200'
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200'
    }
  }

  const getPriorityBorder = (p) => {
    switch (p?.toLowerCase()) {
      case 'high':
        return 'border-l-red-500'
      case 'medium':
        return 'border-l-amber-500'
      case 'low':
        return 'border-l-emerald-500'
      default:
        return 'border-l-slate-300'
    }
  }

  const pLabel = priorityLabel(t, priority)
  const impactLabel = impact ? t(`dashboard.remediationImpact.${String(impact).toLowerCase()}`, { defaultValue: String(impact) }) : null
  const ownerLabel = owner ? t(`dashboard.remediationOwner.${String(owner)}`, { defaultValue: String(owner) }) : null
  const dueLabel = dueDays ? t('dashboard.remediationDueDays', { days: dueDays }) : null

  const setWorkflowStatus = (next) => {
    setStatus(next)
    if (storageKey) localStorage.setItem(storageKey, next)
  }

  if (forPdf) {
    return (
      <div
        className={`pdf-remediation-item bg-white rounded-xl border border-slate-200 border-l-[4px] ${getPriorityBorder(priority)} mb-5 overflow-hidden w-full max-w-full`}
      >
        <div className="p-4 w-full max-w-full box-border">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full items-center justify-center font-bold text-xs shrink-0">
              {index}
            </span>
            <h4 className="font-semibold text-slate-900 text-base leading-snug flex-1 min-w-[12rem]">{issue}</h4>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getPriorityColor(priority)}`}
            >
              {pLabel}
            </span>
            {esrsStandard ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                {esrsStandard}
              </span>
            ) : null}
            {impactLabel ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">
                {t('dashboard.impact')}: {impactLabel}
              </span>
            ) : null}
            {effort ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">
                {t('dashboard.effort')}: {effort}
              </span>
            ) : null}
            {ownerLabel ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">
                {t('dashboard.owner')}: {ownerLabel}
              </span>
            ) : null}
            {dueLabel ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">
                {dueLabel}
              </span>
            ) : null}
          </div>
          {rationale ? (
            <p className="text-sm text-slate-600 leading-relaxed mb-4">{rationale}</p>
          ) : null}

          <div className="flex flex-col gap-4 w-full">
            <div className="p-4 bg-red-50/80 rounded-xl border border-red-100 w-full box-border">
              <h5 className="text-xs font-semibold text-red-700 flex items-center gap-1 uppercase tracking-wider mb-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {t('dashboard.incriminatedText')}
              </h5>
              <p className="text-sm text-slate-800 leading-relaxed bg-white p-3 rounded-lg border border-red-100 whitespace-pre-wrap break-words">
                {currentText ? `"${currentText}"` : t('dashboard.sectionMissing')}
              </p>
            </div>
            <div className="p-4 bg-emerald-50/80 rounded-xl border border-emerald-100 w-full box-border">
              <h5 className="text-xs font-semibold text-emerald-700 flex items-center gap-1 uppercase tracking-wider mb-2">
                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                {t('dashboard.remediationAsShouldBe')}
              </h5>
              <p className="text-sm text-slate-800 leading-relaxed bg-white p-3 rounded-lg border border-emerald-100 whitespace-pre-wrap break-words">
                {suggestedText ? `"${suggestedText}"` : t('dashboard.noSuggestedText')}
              </p>
            </div>
          </div>

          {citations.length > 0 ? (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {t('dashboard.citations')}
              </p>
              <div className="flex flex-col gap-1">
                {citations.slice(0, 3).map((c, idx) => (
                  <a key={idx} href={c.url} className="text-xs text-emerald-700 underline break-words">
                    {c.title || c.url}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 border-l-[3px] ${getPriorityBorder(priority)} hover:shadow-sm transition-all duration-200 overflow-hidden`}
    >
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-3 p-4 sm:p-5 text-left hover:bg-slate-50/50 transition-colors"
      >
        <div className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold text-xs mt-0.5">
          {index}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <h4 className="font-semibold text-slate-900 text-sm">{issue}</h4>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border uppercase tracking-wider ${getPriorityColor(priority)}`}
            >
              {pLabel}
            </span>
            {esrsStandard ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wider">
                {esrsStandard}
              </span>
            ) : null}
            {impactLabel ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-50 text-slate-700 border border-slate-200 uppercase tracking-wider">
                {t('dashboard.impact')}: {impactLabel}
              </span>
            ) : null}
            {effort ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-50 text-slate-700 border border-slate-200 uppercase tracking-wider">
                {t('dashboard.effort')}: {effort}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5 mb-1">
            {metaLabel(t, 'dashboard.owner', ownerLabel)}
            {metaLabel(t, 'dashboard.due', dueLabel)}
          </div>
          {rationale ? <p className="text-xs text-slate-500 line-clamp-2">{rationale}</p> : null}
        </div>
        <div className="shrink-0 mt-1 text-slate-400">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {expanded && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0">
          {showWorkflow ? (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">{t('dashboard.status')}:</span>
              <select
                value={status}
                onChange={(e) => setWorkflowStatus(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
              >
                <option value="todo">{t('dashboard.statusTodo')}</option>
                <option value="in_progress">{t('dashboard.statusInProgress')}</option>
                <option value="done">{t('dashboard.statusDone')}</option>
              </select>
            </div>
          ) : null}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 bg-red-50/50 rounded-xl border border-red-100">
              <div className="flex items-center justify-between mb-2">
                <h5 className="text-xs font-semibold text-red-700 flex items-center gap-1 uppercase tracking-wider">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {t('dashboard.incriminatedText')}
                </h5>
                {currentText ? (
                  <button
                    type="button"
                    onClick={() => handleCopy(currentText, 'current')}
                    className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5 font-medium"
                  >
                    <Copy className="w-3 h-3" />
                    {copied.current ? t('dashboard.copied') : t('dashboard.copy')}
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-red-100 whitespace-pre-wrap break-words">
                {currentText ? `"${currentText}"` : t('dashboard.sectionMissing')}
              </p>
            </div>

            <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100">
              <div className="flex items-center justify-between mb-2">
                <h5 className="text-xs font-semibold text-emerald-700 flex items-center gap-1 uppercase tracking-wider">
                  <CheckCircle className="w-3.5 h-3.5" />
                  {t('dashboard.remediationAsShouldBe')}
                </h5>
                {suggestedText ? (
                  <button
                    type="button"
                    onClick={() => handleCopy(suggestedText, 'suggested')}
                    className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5 font-medium"
                  >
                    <Copy className="w-3 h-3" />
                    {copied.suggested ? t('dashboard.copied') : t('dashboard.copy')}
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-emerald-100 whitespace-pre-wrap break-words">
                {suggestedText ? `"${suggestedText}"` : t('dashboard.noSuggestedText')}
              </p>
            </div>
          </div>

          {citations.length > 0 ? (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {t('dashboard.citations')}
              </p>
              <div className="flex flex-col gap-1">
                {citations.slice(0, 3).map((c, idx) => (
                  <a key={idx} href={c.url} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-700 underline break-words">
                    {c.title || c.url}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
