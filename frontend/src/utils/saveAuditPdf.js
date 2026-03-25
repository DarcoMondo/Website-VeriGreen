import i18n from '../i18n'

/**
 * Build PDF from a full audit report (Dashboard-like layout).
 * html2canvas (used by html2pdf) does NOT capture elements positioned off-screen
 * (e.g. left: -10000px) — result is a blank PDF. We render in a temporary on-screen overlay.
 */
export async function saveAuditAsPdf(filename = 'audit-report', options = {}) {
  const { auditData = null, companyInfo = null } = options

  let root = null
  let overlay = null

  try {
    const html2pdfModule = await import('html2pdf.js')
    const html2pdf = html2pdfModule.default || html2pdfModule
    if (!html2pdf) throw new Error('html2pdf.js is not available')
    if (!auditData) throw new Error('Missing auditData for PDF generation')

    const ReactModule = await import('react')
    const React = ReactModule.default || ReactModule
    const ReactDOMClient = await import('react-dom/client')
    const { I18nextProvider } = await import('react-i18next')
    const PdfReportModule = await import('../components/PdfReport.jsx')
    const PdfReport = PdfReportModule.default

    overlay = document.createElement('div')
    overlay.setAttribute('data-pdf-export-overlay', 'true')
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:2147483646',
      'background:#ffffff',
      'overflow:auto',
      '-webkit-overflow-scrolling:touch',
    ].join(';')

    const wrapper = document.createElement('div')
    wrapper.style.cssText = [
      'width:min(100%, 56rem)',
      'max-width:56rem',
      'margin:0 auto',
      'padding:1.5rem',
      'background:#ffffff',
      'box-sizing:border-box',
    ].join(';')

    const banner = document.createElement('div')
    banner.style.cssText = [
      'position:sticky',
      'top:0',
      'z-index:2',
      'padding:0.75rem 1rem',
      'margin-bottom:1rem',
      'background:#ecfdf5',
      'border:1px solid #a7f3d0',
      'border-radius:0.75rem',
      'font-size:0.875rem',
      'font-weight:600',
      'color:#065f46',
      'font-family:system-ui,-apple-system,sans-serif',
    ].join(';')
    banner.textContent = i18n.t('pdf.generatingBanner')

    const mountPoint = document.createElement('div')
    mountPoint.className = 'pdf-export-mount'

    wrapper.appendChild(banner)
    wrapper.appendChild(mountPoint)
    overlay.appendChild(wrapper)
    document.body.appendChild(overlay)

    root = ReactDOMClient.createRoot(mountPoint)
    root.render(
      React.createElement(
        I18nextProvider,
        { i18n },
        React.createElement(PdfReport, { auditData, companyInfo })
      )
    )

    // Wait for paint: React + expandAll on checklist + charts/SVG
    await new Promise((r) => requestAnimationFrame(r))
    await new Promise((r) => requestAnimationFrame(r))
    await new Promise((r) => setTimeout(r, 400))
    await new Promise((r) => setTimeout(r, 800))

    if (banner.parentNode) {
      banner.parentNode.removeChild(banner)
    }

    const opt = {
      margin: [10, 10, 14, 10],
      filename: `${filename}.pdf`,
      image: { type: 'jpeg', quality: 0.92 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        letterRendering: true,
        scrollX: 0,
        scrollY: 0,
        windowWidth: wrapper.scrollWidth,
        windowHeight: wrapper.scrollHeight,
        logging: false,
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait',
        compress: true,
      },
      pagebreak: { mode: ['css', 'legacy'] },
    }

    const company = (auditData.companyName || companyInfo?.companyName || 'audit').toString()
    const footerLeft = `VeriGreen • ${company}`

    await html2pdf()
      .set(opt)
      .from(wrapper)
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
  } catch (error) {
    console.error('Error generating PDF:', error)
    alert('Error saving PDF: ' + (error.message || error))
  } finally {
    if (root) {
      try {
        root.unmount()
      } catch {
        /* ignore */
      }
    }
    if (overlay?.parentElement) {
      overlay.parentElement.removeChild(overlay)
    }
  }
}
