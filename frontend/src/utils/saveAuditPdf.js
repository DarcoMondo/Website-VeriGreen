import i18n from '../i18n'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function formatDateISO(isoLike) {
  try {
    const d = isoLike ? new Date(isoLike) : new Date()
    if (Number.isNaN(d.getTime())) return ''
    const lang = (i18n.language || 'en').startsWith('it') ? 'it-IT' : 'en-GB'
    return d.toLocaleDateString(lang, { year: 'numeric', month: 'long', day: '2-digit' })
  } catch {
    return ''
  }
}

function toRiskLabel(level = '') {
  const l = String(level || '').toLowerCase()
  if (l === 'high') return i18n.t('pdf.riskHigh')
  if (l === 'low') return i18n.t('pdf.riskLow')
  return i18n.t('pdf.riskMedium')
}

function scoreToDisplay(ci) {
  if (typeof ci !== 'number') return '—'
  return `${Math.round((1 - ci) * 100)}/100`
}

function renderRemediationSection(auditData) {
  const remediation = auditData?.remediationPlan || []
  const hasItems = remediation.length > 0

  if (!hasItems) {
    return `
      <section class="section page-break">
        <h2 class="h2">${escapeHtml(i18n.t('pdf.remediationTitle'))}</h2>
        <p class="muted">${escapeHtml(i18n.t('pdf.remediationSubtitle'))}</p>
        <div class="card soft">
          <div class="empty">
            <div class="emptyTitle">${escapeHtml(i18n.t('pdf.noRemediationTitle'))}</div>
            <div class="emptyBody">${escapeHtml(i18n.t('pdf.noRemediationBody'))}</div>
          </div>
        </div>
      </section>
    `
  }

  const itemsHtml = remediation.map((item, idx) => {
    const issue = item?.issue || item?.title || i18n.t('pdf.remediationItem')
    const rationale = item?.rationale || item?.description || ''
    const currentText = item?.currentText || ''
    const suggestedText = item?.suggestedText || ''
    const priority = (item?.priority || 'medium').toLowerCase()
    const esrs = item?.esrsStandard || ''

    const badgeClass = priority === 'high' ? 'badge red' : priority === 'low' ? 'badge green' : 'badge amber'
    const priorityLabel = priority === 'high'
      ? i18n.t('pdf.priorityHigh')
      : priority === 'low'
        ? i18n.t('pdf.priorityLow')
        : i18n.t('pdf.priorityMedium')

    return `
      <div class="remItem avoid-break">
        <div class="remHeader">
          <div class="indexDot">${idx + 1}</div>
          <div class="remMeta">
            <div class="remTitleRow">
              <div class="remTitle">${escapeHtml(issue)}</div>
              <span class="${badgeClass}">${escapeHtml(priorityLabel)}</span>
              ${esrs ? `<span class="badge blue">${escapeHtml(esrs)}</span>` : ''}
            </div>
            ${rationale ? `<div class="remRationale">${escapeHtml(rationale)}</div>` : ''}
          </div>
        </div>
        <div class="cols2">
          <div class="box bad">
            <div class="boxTitle">${escapeHtml(i18n.t('pdf.currentText'))}</div>
            <div class="quote">${currentText ? `"${escapeHtml(currentText)}"` : escapeHtml(i18n.t('pdf.sectionMissing'))}</div>
          </div>
          <div class="box good">
            <div class="boxTitle">${escapeHtml(i18n.t('pdf.suggestedText'))}</div>
            <div class="quote">${suggestedText ? `"${escapeHtml(suggestedText)}"` : escapeHtml(i18n.t('pdf.noSuggestedText'))}</div>
          </div>
        </div>
      </div>
    `
  }).join('')

  return `
    <section class="section page-break">
      <h2 class="h2">${escapeHtml(i18n.t('pdf.remediationTitle'))}</h2>
      <p class="muted">${escapeHtml(i18n.t('pdf.remediationSubtitle'))}</p>
      <div class="callout warn">
        <strong>${escapeHtml(i18n.t('pdf.disclaimerTitle'))}</strong>
        <span>${escapeHtml(i18n.t('dashboard.disclaimer'))}</span>
      </div>
      <div class="stack">
        ${itemsHtml}
      </div>
      <div class="callout ok">
        <strong>${escapeHtml(i18n.t('pdf.nextStepsTitle'))}</strong>
        <ul class="bullets">
          <li>${escapeHtml(i18n.t('pdf.nextStep1'))}</li>
          <li>${escapeHtml(i18n.t('pdf.nextStep2'))}</li>
          <li>${escapeHtml(i18n.t('pdf.nextStep3'))}</li>
          <li>${escapeHtml(i18n.t('pdf.nextStep4'))}</li>
        </ul>
      </div>
    </section>
  `
}

function renderOverviewSection(auditData) {
  const company = auditData?.companyName || ''
  const industry = auditData?.industry || ''
  const date = formatDateISO(auditData?.auditDate)
  const riskLevel = auditData?.regulatoryExposureIndicator?.level || 'medium'
  const score = scoreToDisplay(auditData?.regulatoryExposureIndicator?.confidenceIndicator)
  const summary = auditData?.regulatoryExposureIndicator?.summary || ''
  const remediationCount = auditData?.remediationPlan?.length || 0
  const greenwashing = !!auditData?.greenwashing?.greenwashingRiskSignalsDetected

  const riskPillClass = String(riskLevel).toLowerCase() === 'high'
    ? 'pill red'
    : String(riskLevel).toLowerCase() === 'low'
      ? 'pill green'
      : 'pill amber'

  return `
    <section class="section">
      <div class="cover">
        <div class="brandRow">
          <div class="logoMark">VG</div>
          <div class="brandText">VeriGreen</div>
        </div>
        <div class="coverTitle">${escapeHtml(i18n.t('pdf.title'))}</div>
        <div class="coverSub">${escapeHtml(i18n.t('pdf.subtitle'))}</div>
        <div class="coverMeta">
          <div><span class="k">${escapeHtml(i18n.t('pdf.company'))}</span><span class="v">${escapeHtml(company || '—')}</span></div>
          <div><span class="k">${escapeHtml(i18n.t('pdf.industry'))}</span><span class="v">${escapeHtml(industry || '—')}</span></div>
          <div><span class="k">${escapeHtml(i18n.t('pdf.date'))}</span><span class="v">${escapeHtml(date || '—')}</span></div>
        </div>
        <div class="metrics">
          <div class="metric">
            <div class="mLabel">${escapeHtml(i18n.t('pdf.complianceScore'))}</div>
            <div class="mValue">${escapeHtml(score)}</div>
          </div>
          <div class="metric">
            <div class="mLabel">${escapeHtml(i18n.t('pdf.riskLevel'))}</div>
            <div class="mValue"><span class="${riskPillClass}">${escapeHtml(toRiskLabel(riskLevel))}</span></div>
          </div>
          <div class="metric">
            <div class="mLabel">${escapeHtml(i18n.t('pdf.remediationItems'))}</div>
            <div class="mValue">${escapeHtml(String(remediationCount))}</div>
          </div>
          <div class="metric">
            <div class="mLabel">${escapeHtml(i18n.t('pdf.greenClaimsSignals'))}</div>
            <div class="mValue">${greenwashing ? escapeHtml(i18n.t('pdf.yes')) : escapeHtml(i18n.t('pdf.no'))}</div>
          </div>
        </div>
      </div>

      <div class="page-break"></div>

      <h2 class="h2">${escapeHtml(i18n.t('pdf.overviewTitle'))}</h2>
      <div class="card">
        <div class="row">
          <div class="label">${escapeHtml(i18n.t('pdf.regulatorySummary'))}</div>
          <div class="value">${escapeHtml(summary || '—')}</div>
        </div>
      </div>
    </section>
  `
}

function renderEvidenceSection(auditData) {
  const news = auditData?.evidenceLocker?.newsArticles || []
  const wikiUrl = auditData?.evidenceLocker?.wikipedia?.url || ''
  const carbon = auditData?.evidenceLocker?.carbonBenchmark || {}

  const newsHtml = news.length
    ? `<ol class="sources">
        ${news.slice(0, 8).map(a => {
          const title = a?.title || ''
          const url = a?.url || ''
          const source = a?.source?.name || a?.source || ''
          return `<li><span class="srcTitle">${escapeHtml(title || '—')}</span>${source ? ` <span class="srcMeta">(${escapeHtml(source)})</span>` : ''}${url ? `<div class="srcUrl">${escapeHtml(url)}</div>` : ''}</li>`
        }).join('')}
      </ol>`
    : `<div class="muted">${escapeHtml(i18n.t('pdf.noEvidence'))}</div>`

  const carbonHtml = carbon && (carbon.sector_average || carbon.unit || carbon.source)
    ? `<div class="kvGrid">
        <div><span class="k">${escapeHtml(i18n.t('pdf.carbonSource'))}</span><span class="v">${escapeHtml(carbon.source || '—')}</span></div>
        <div><span class="k">${escapeHtml(i18n.t('pdf.carbonIndustry'))}</span><span class="v">${escapeHtml(carbon.industry || '—')}</span></div>
        <div><span class="k">${escapeHtml(i18n.t('pdf.carbonAverage'))}</span><span class="v">${escapeHtml(carbon.sector_average ?? '—')}</span></div>
        <div><span class="k">${escapeHtml(i18n.t('pdf.carbonUnit'))}</span><span class="v">${escapeHtml(carbon.unit || '—')}</span></div>
      </div>`
    : `<div class="muted">${escapeHtml(i18n.t('pdf.noCarbonData'))}</div>`

  return `
    <section class="section page-break">
      <h2 class="h2">${escapeHtml(i18n.t('pdf.evidenceTitle'))}</h2>
      <p class="muted">${escapeHtml(i18n.t('pdf.evidenceSubtitle'))}</p>

      <div class="card">
        <h3 class="h3">${escapeHtml(i18n.t('pdf.evidenceNews'))}</h3>
        ${newsHtml}
      </div>

      <div class="card">
        <h3 class="h3">${escapeHtml(i18n.t('pdf.evidenceWiki'))}</h3>
        ${wikiUrl ? `<div class="srcUrl">${escapeHtml(wikiUrl)}</div>` : `<div class="muted">${escapeHtml(i18n.t('pdf.noEvidence'))}</div>`}
      </div>

      <div class="card">
        <h3 class="h3">${escapeHtml(i18n.t('pdf.evidenceCarbon'))}</h3>
        ${carbonHtml}
      </div>
    </section>
  `
}

function renderCsrdChecklistSection(auditData) {
  const gaps = auditData?.csrdGaps || {}
  const keys = [
    { key: 'esrs1', label: 'ESRS 1' },
    { key: 'esrs2', label: 'ESRS 2' },
    { key: 'e1_climate', label: 'E1' },
    { key: 'e2_pollution', label: 'E2' },
    { key: 'e3_water', label: 'E3' },
    { key: 'e4_biodiversity', label: 'E4' },
    { key: 'e5_resources', label: 'E5' },
    { key: 's1_workforce', label: 'S1' },
    { key: 's2_valuechain', label: 'S2' },
    { key: 's3_communities', label: 'S3' },
    { key: 's4_consumers', label: 'S4' },
    { key: 'g1_governance', label: 'G1' },
  ]

  const rows = keys.map(({ key, label }) => {
    const data = gaps?.[key]
    const found = !!data?.found
    const missing = Array.isArray(data?.missing) ? data.missing : []
    const status = found ? i18n.t('pdf.indicated') : i18n.t('pdf.requiresReview')
    const statusClass = found ? 'status ok' : 'status warn'
    const missingText = missing.length ? missing.slice(0, 4).join(' • ') : '—'
    return `
      <tr>
        <td class="tdKey">${escapeHtml(label)}</td>
        <td><span class="${statusClass}">${escapeHtml(status)}</span></td>
        <td class="tdMissing">${escapeHtml(missingText)}</td>
      </tr>
    `
  }).join('')

  return `
    <section class="section page-break">
      <h2 class="h2">${escapeHtml(i18n.t('pdf.checklistTitle'))}</h2>
      <p class="muted">${escapeHtml(i18n.t('pdf.checklistSubtitle'))}</p>
      <div class="card">
        <table class="table">
          <thead>
            <tr>
              <th>${escapeHtml(i18n.t('pdf.standard'))}</th>
              <th>${escapeHtml(i18n.t('pdf.status'))}</th>
              <th>${escapeHtml(i18n.t('pdf.missing'))}</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    </section>
  `
}

function buildPrintableHtml(auditData, includeRemediation) {
  const styles = `
    <style>
      :root{
        --text:#0f172a;
        --muted:#475569;
        --line:#e2e8f0;
        --bg:#ffffff;
        --soft:#f8fafc;
        --emerald:#10b981;
        --emerald-2:#047857;
        --amber:#f59e0b;
        --red:#ef4444;
        --blue:#2563eb;
      }
      *{ box-sizing:border-box; }
      body{ margin:0; background:var(--bg); color:var(--text); font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,Arial,sans-serif; }
      .doc{ width: 210mm; padding: 14mm 14mm 16mm; margin:0 auto; }
      .section{ margin-bottom: 14mm; }
      .h2{ font-size: 20px; margin:0 0 6px; letter-spacing: -0.02em; }
      .h3{ font-size: 14px; margin:0 0 10px; color: var(--text); }
      .muted{ color: var(--muted); font-size: 12px; margin:0 0 12px; }
      .card{ border:1px solid var(--line); border-radius: 12px; padding: 12px 12px; background: #fff; margin-bottom: 10px; }
      .card.soft{ background: var(--soft); }
      .row{ display:flex; gap:12px; }
      .label{ width: 170px; flex: 0 0 auto; color: var(--muted); font-size: 12px; }
      .value{ flex: 1 1 auto; font-size: 12px; color: var(--text); line-height: 1.6; white-space: pre-wrap; }
      .cover{ border:1px solid var(--line); border-radius: 16px; padding: 18px; background: linear-gradient(135deg, #ecfdf5 0%, #ffffff 45%, #f8fafc 100%); }
      .brandRow{ display:flex; align-items:center; gap:10px; margin-bottom: 18px; }
      .logoMark{ width:34px; height:34px; border-radius: 10px; display:flex; align-items:center; justify-content:center; background:#d1fae5; color: var(--emerald-2); font-weight: 800; font-size: 12px; }
      .brandText{ font-weight: 800; letter-spacing: -0.02em; }
      .coverTitle{ font-size: 28px; font-weight: 900; margin: 0 0 6px; letter-spacing:-0.03em; }
      .coverSub{ font-size: 13px; color: var(--muted); margin-bottom: 14px; }
      .coverMeta{ display:grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 14px; }
      .coverMeta .k{ display:block; font-size: 10px; color: var(--muted); margin-bottom: 4px; }
      .coverMeta .v{ display:block; font-size: 12px; font-weight: 650; }
      .metrics{ display:grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
      .metric{ border:1px solid var(--line); background:#fff; border-radius: 12px; padding: 10px; }
      .mLabel{ font-size:10px; color:var(--muted); margin-bottom: 4px; }
      .mValue{ font-size:16px; font-weight: 850; letter-spacing: -0.02em; }
      .pill{ display:inline-flex; align-items:center; padding: 4px 8px; border-radius: 999px; border:1px solid; font-size: 11px; font-weight: 750; }
      .pill.red{ color:#991b1b; background:#fef2f2; border-color:#fecaca; }
      .pill.amber{ color:#92400e; background:#fffbeb; border-color:#fde68a; }
      .pill.green{ color:#065f46; background:#ecfdf5; border-color:#a7f3d0; }
      .callout{ border-radius: 12px; padding: 10px 12px; border:1px solid; font-size: 11px; line-height: 1.55; color: var(--text); display:flex; gap:8px; }
      .callout strong{ white-space: nowrap; }
      .callout.warn{ background:#fffbeb; border-color:#fde68a; }
      .callout.ok{ background:#ecfdf5; border-color:#a7f3d0; }
      .stack{ display:flex; flex-direction: column; gap: 10px; }
      .remItem{ border:1px solid var(--line); border-radius: 12px; padding: 12px; background: #fff; }
      .remHeader{ display:flex; gap:10px; margin-bottom: 10px; }
      .indexDot{ width:26px; height:26px; border-radius: 999px; background:#d1fae5; color:var(--emerald-2); display:flex; align-items:center; justify-content:center; font-weight: 850; font-size: 12px; flex: 0 0 auto; margin-top: 2px; }
      .remTitleRow{ display:flex; flex-wrap: wrap; gap:6px; align-items: center; }
      .remTitle{ font-weight: 850; font-size: 13px; margin-right: 4px; }
      .remRationale{ font-size: 11px; color: var(--muted); margin-top: 4px; line-height: 1.5; }
      .badge{ display:inline-flex; align-items:center; border-radius: 999px; padding: 3px 7px; border:1px solid; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; }
      .badge.red{ background:#fef2f2; border-color:#fecaca; color:#991b1b; }
      .badge.amber{ background:#fffbeb; border-color:#fde68a; color:#92400e; }
      .badge.green{ background:#ecfdf5; border-color:#a7f3d0; color:#065f46; }
      .badge.blue{ background:#eff6ff; border-color:#bfdbfe; color:#1d4ed8; }
      .cols2{ display:grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .box{ border:1px solid var(--line); border-radius: 10px; padding: 10px; background: #fff; }
      .boxTitle{ font-size:10px; font-weight: 850; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.08em; }
      .box.bad{ background:#fff7f7; border-color:#fee2e2; }
      .box.bad .boxTitle{ color:#991b1b; }
      .box.good{ background:#f6fffb; border-color:#d1fae5; }
      .box.good .boxTitle{ color:#065f46; }
      .quote{ font-size: 11px; line-height: 1.55; color: var(--text); white-space: pre-wrap; }
      .empty{ padding: 18px; text-align:center; }
      .emptyTitle{ font-weight: 900; margin-bottom: 6px; }
      .emptyBody{ color: var(--muted); font-size: 12px; }
      .table{ width:100%; border-collapse: collapse; font-size: 11px; }
      .table th{ text-align:left; font-size:10px; color: var(--muted); font-weight: 850; padding: 8px; border-bottom:1px solid var(--line); }
      .table td{ padding: 8px; border-bottom:1px solid #f1f5f9; vertical-align: top; }
      .tdKey{ font-weight: 850; }
      .tdMissing{ color: var(--muted); }
      .status{ display:inline-flex; padding: 3px 7px; border-radius: 999px; font-size: 10px; font-weight: 800; border:1px solid; }
      .status.ok{ background:#ecfdf5; color:#065f46; border-color:#a7f3d0; }
      .status.warn{ background:#fffbeb; color:#92400e; border-color:#fde68a; }
      .kvGrid{ display:grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .kvGrid .k{ display:block; font-size: 10px; color: var(--muted); margin-bottom: 3px; }
      .kvGrid .v{ display:block; font-size: 12px; font-weight: 750; }
      .sources{ margin:0; padding-left: 18px; }
      .sources li{ margin: 0 0 8px; }
      .srcTitle{ font-weight: 750; }
      .srcMeta{ color: var(--muted); font-size: 10px; }
      .srcUrl{ color: #0f172a; font-size: 10px; word-break: break-all; margin-top: 3px; }
      .bullets{ margin: 6px 0 0; padding-left: 18px; }
      .bullets li{ margin: 0 0 6px; }
      .page-break{ height: 1px; margin: 0; }
      .avoid-break{ break-inside: avoid; page-break-inside: avoid; }
      @media print{
        .doc{ padding:0; }
      }
    </style>
  `

  const sections = [
    renderOverviewSection(auditData),
    renderCsrdChecklistSection(auditData),
    includeRemediation ? renderRemediationSection(auditData) : '',
    renderEvidenceSection(auditData),
  ].join('')

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        ${styles}
      </head>
      <body>
        <div class="doc">
          ${sections}
        </div>
      </body>
    </html>
  `
}

/**
 * Save the current page as PDF
 * @param {string} filename - Name of the PDF file (without .pdf extension)
 * @param {object} options - Options object
 * @param {boolean} options.includeRemediation - Whether to include remediation plan in the PDF
 * @param {object} options.auditData - Audit data to generate remediation section
 */
export async function saveAuditAsPdf(filename = 'audit-report', options = {}) {
  const { includeRemediation = false, auditData = null } = options

  try {
    const html2pdfModule = await import('html2pdf.js')
    const html2pdf = html2pdfModule.default || html2pdfModule
    if (!html2pdf) throw new Error('html2pdf.js is not available')

    if (!auditData) throw new Error('Missing auditData for PDF generation')

    // Build a dedicated print DOM (do NOT screenshot current UI)
    const wrapper = document.createElement('div')
    wrapper.style.position = 'fixed'
    wrapper.style.left = '-10000px'
    wrapper.style.top = '0'
    wrapper.style.width = '210mm'
    wrapper.style.background = '#ffffff'
    wrapper.style.zIndex = '-1'

    const html = buildPrintableHtml(auditData, includeRemediation)

    const iframe = document.createElement('iframe')
    iframe.style.width = '210mm'
    iframe.style.height = '297mm'
    iframe.style.border = '0'
    wrapper.appendChild(iframe)
    document.body.appendChild(wrapper)

    await new Promise((resolve) => {
      iframe.onload = resolve
      iframe.srcdoc = html
    })

    // Give fonts/layout one tick
    await new Promise(r => setTimeout(r, 150))

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    const el = doc?.body
    if (!el) throw new Error('Could not render printable document')

    const opt = {
      margin: [10, 10, 12, 10],
      filename: `${filename}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        letterRendering: true,
        scrollX: 0,
        scrollY: 0,
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait',
        compress: true,
      },
      pagebreak: { mode: ['css', 'legacy'] },
    }

    const company = (auditData.companyName || 'audit').toString()
    const footerLeft = `VeriGreen • ${company}`

    await html2pdf()
      .set(opt)
      .from(el)
      .toPdf()
      .get('pdf')
      .then((pdf) => {
        const pageCount = pdf.internal.getNumberOfPages()
        const pageWidth = pdf.internal.pageSize.getWidth()
        const pageHeight = pdf.internal.pageSize.getHeight()

        pdf.setFontSize(9)
        pdf.setTextColor(120)

        for (let i = 1; i <= pageCount; i++) {
          pdf.setPage(i)
          pdf.text(footerLeft, 10, pageHeight - 6)
          pdf.text(`${i}/${pageCount}`, pageWidth - 10, pageHeight - 6, { align: 'right' })
        }
      })
      .save()

    if (wrapper.parentElement) wrapper.parentElement.removeChild(wrapper)
  } catch (error) {
    console.error('Error generating PDF:', error)
    alert('Error saving PDF: ' + (error.message || error))
  }
}

