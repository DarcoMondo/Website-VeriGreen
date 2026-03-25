import i18n from '../i18n'

/**
 * Build PDF from a full audit report (Dashboard-like layout).
 * html2canvas often rasterizes off-screen roots as blank. We mount off-screen (no visible UI),
 * then use html2canvas `onclone` to reset position on the cloned node so capture is correct.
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
    overlay.setAttribute('aria-hidden', 'true')
    overlay.style.cssText = [
      'position:fixed',
      'left:-10000px',
      'top:0',
      'width:794px',
      'max-width:794px',
      'pointer-events:none',
      'z-index:-1',
      'overflow:visible',
      'background:#ffffff',
    ].join(';')

    const wrapper = document.createElement('div')
    wrapper.setAttribute('data-pdf-wrapper', 'true')
    wrapper.style.cssText = [
      'width:min(100%, 56rem)',
      'max-width:56rem',
      'margin:0 auto',
      'padding:1.5rem',
      'background:#ffffff',
      'box-sizing:border-box',
    ].join(';')

    const mountPoint = document.createElement('div')
    mountPoint.className = 'pdf-export-mount'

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
        onclone: (clonedDoc, clonedElement) => {
          const node =
            clonedElement?.closest?.('[data-pdf-wrapper]') ||
            clonedDoc.querySelector('[data-pdf-wrapper]')
          if (!node?.style) return
          node.style.cssText = [
            'width:794px',
            'max-width:794px',
            'margin:0',
            'padding:1.5rem',
            'background:#ffffff',
            'box-sizing:border-box',
            'position:relative',
            'left:0',
            'top:0',
            'transform:none',
            'opacity:1',
            'visibility:visible',
          ].join(';')
        },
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
