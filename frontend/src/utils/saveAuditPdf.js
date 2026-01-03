/**
 * Generate HTML for Remediation Plan section
 */
function generateRemediationHTML(auditData, companyInfo) {
  if (!auditData?.remediationPlan || auditData.remediationPlan.length === 0) {
    return `
      <div style="page-break-before: always; padding: 24px; background: white;">
        <h1 style="font-size: 32px; font-weight: bold; color: #0f172a; margin-bottom: 8px;">
          Action Plan & Remediation
        </h1>
        <p style="font-size: 18px; color: #475569; margin-bottom: 24px;">
          AI-generated corrections to avoid legal penalties
        </p>
        <div style="padding: 48px; text-align: center; background: #f8fafc; border-radius: 8px;">
          <p style="font-size: 18px; color: #334155; font-weight: 500;">
            No critical remediation items identified
          </p>
          <p style="color: #64748b; margin-top: 8px;">
            No critical areas requiring immediate review were identified in this preliminary assessment.
          </p>
        </div>
      </div>
    `
  }

  let remediationItemsHTML = auditData.remediationPlan.map((item, index) => `
    <div style="page-break-inside: avoid; padding: 24px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 16px;">
      <div style="display: flex; gap: 16px;">
        <div style="flex-shrink: 0; width: 32px; height: 32px; background: #d1fae5; color: #047857; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600;">
          ${index + 1}
        </div>
        <div style="flex: 1;">
          <h4 style="font-weight: 600; color: #0f172a; margin-bottom: 8px;">${item.issue || 'Issue'}</h4>
          <p style="font-size: 14px; color: #475569; margin-bottom: 16px;">${item.rationale || ''}</p>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px;">
            <div style="padding: 16px; background: white; border-radius: 8px; border: 1px solid #e2e8f0;">
              <h5 style="font-size: 14px; font-weight: 500; color: #b91c1c; margin-bottom: 8px;">Current Text</h5>
              <p style="font-size: 14px; color: #334155; font-style: italic; background: #fef2f2; padding: 8px; border-radius: 4px;">
                "${item.currentText || 'N/A'}"
              </p>
            </div>
            <div style="padding: 16px; background: white; border-radius: 8px; border: 2px solid #86efac;">
              <h5 style="font-size: 14px; font-weight: 500; color: #047857; margin-bottom: 8px;">Suggested Text</h5>
              <p style="font-size: 14px; color: #334155; background: #f0fdf4; padding: 8px; border-radius: 4px;">
                "${item.suggestedText || 'N/A'}"
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `).join('')

  return `
    <div style="page-break-before: always; padding: 24px; background: white;">
      <h1 style="font-size: 32px; font-weight: bold; color: #0f172a; margin-bottom: 8px;">
        Action Plan & Remediation
      </h1>
      <p style="font-size: 18px; color: #475569; margin-bottom: 24px;">
        AI-assisted suggestions for further review
      </p>
      <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <p style="font-size: 12px; color: #92400e; margin: 0; line-height: 1.5;">
          <strong>Disclaimer:</strong> This analysis is generated for informational and pre-audit purposes only. 
          It does not constitute legal advice, certification, or a determination of regulatory compliance. 
          Final assessment must be performed by qualified professionals.
        </p>
      </div>
      <div style="background: white; border-radius: 12px; border: 1px solid #e2e8f0; padding: 24px; margin-bottom: 24px;">
        <h2 style="font-size: 24px; font-weight: 600; color: #1e293b; margin-bottom: 24px;">
          Correction List
        </h2>
        ${remediationItemsHTML}
      </div>
      <div style="background: linear-gradient(to right, #ecfdf5, #f8fafc); border: 1px solid #86efac; border-radius: 12px; padding: 24px;">
        <h3 style="font-size: 20px; font-weight: 600; color: #1e293b; margin-bottom: 12px;">
          Next Steps
        </h3>
        <ul style="list-style: none; padding: 0; margin: 0; space-y: 8px;">
          <li style="display: flex; align-items: start; gap: 8px; margin-bottom: 8px; color: #334155;">
            <span style="color: #10b981; margin-right: 8px;">✓</span>
            <span>Review each remediation item and implement suggested changes</span>
          </li>
          <li style="display: flex; align-items: start; gap: 8px; margin-bottom: 8px; color: #334155;">
            <span style="color: #10b981; margin-right: 8px;">✓</span>
            <span>Ensure all mandatory ESRS disclosures are included</span>
          </li>
          <li style="display: flex; align-items: start; gap: 8px; margin-bottom: 8px; color: #334155;">
            <span style="color: #10b981; margin-right: 8px;">✓</span>
            <span>Verify claims with Life Cycle Assessment (LCA) documentation</span>
          </li>
          <li style="display: flex; align-items: start; gap: 8px; color: #334155;">
            <span style="color: #10b981; margin-right: 8px;">✓</span>
            <span>Re-run audit after implementing changes</span>
          </li>
        </ul>
      </div>
    </div>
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
    // Dynamic import of html2pdf.js
    const html2pdfModule = await import('html2pdf.js')
    const html2pdf = html2pdfModule.default || html2pdfModule

    if (!html2pdf) {
      throw new Error('html2pdf.js non è disponibile')
    }

    // Find the main content
    const allMinHeightElements = document.querySelectorAll('.min-h-screen')
    let mainContent = null
    
    for (const el of allMinHeightElements) {
      if (el.children.length > 0 && el !== document.body) {
        mainContent = el
        break
      }
    }

    if (!mainContent) {
      mainContent = document.querySelector('main') || 
                   document.querySelector('[role="main"]') ||
                   document.querySelector('.max-w-7xl')?.parentElement ||
                   document.querySelector('.max-w-5xl')?.parentElement
    }

    if (!mainContent) {
      mainContent = document.body
    }

    console.log('Found content element:', mainContent)

    // Hide navbar temporarily
    const navbar = document.querySelector('header')
    const originalNavbarDisplay = navbar ? navbar.style.display : null
    if (navbar) {
      navbar.style.display = 'none'
    }

    // Open all accordions before generating PDF
    // This is done by clicking all accordion buttons that are closed
    const openAllAccordions = () => {
      // Find all accordion buttons in ESRSDetailedChecklist
      // They are buttons with class containing "bg-slate-50" that have a chevron icon
      const accordionButtons = mainContent.querySelectorAll('button.w-full.p-4.bg-slate-50')
      
      accordionButtons.forEach(button => {
        // Check if the accordion is closed by looking for ChevronDown icon
        // or by checking if the next sibling (content div) doesn't exist or is hidden
        const nextSibling = button.nextElementSibling
        const isClosed = !nextSibling || 
                        !nextSibling.classList.contains('p-4') ||
                        nextSibling.style.display === 'none'
        
        // Also check for ChevronDown icon (closed state)
        const svg = button.querySelector('svg')
        if (svg) {
          // Check if it's ChevronDown by looking at siblings or the icon itself
          const hasChevronDown = button.querySelector('svg') && 
                                 (nextSibling === null || !nextSibling.classList.contains('p-4'))
          
          if (isClosed || hasChevronDown) {
            // Click to open the accordion
            button.click()
          }
        } else if (isClosed) {
          button.click()
        }
      })
    }

    // Open all accordions
    openAllAccordions()
    
    // Wait for accordions to open and render (React needs time to update)
    await new Promise(resolve => setTimeout(resolve, 600))

    // Add remediation content directly to the page if needed
    let remediationDiv = null
    
    if (includeRemediation && auditData) {
      // Add remediation section directly to the main content (visible but will be in PDF)
      const remediationHTML = generateRemediationHTML(auditData, null)
      remediationDiv = document.createElement('div')
      remediationDiv.innerHTML = remediationHTML
      remediationDiv.style.width = '100%'
      remediationDiv.style.backgroundColor = '#ffffff'
      
      // Append to mainContent so it's part of the visible DOM
      mainContent.appendChild(remediationDiv)
      
      // Force reflow and wait for rendering
      remediationDiv.offsetHeight // Force reflow
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    // Wait a moment for the layout to adjust
    await new Promise(resolve => setTimeout(resolve, 300))

    // Configure PDF options
    const opt = {
      margin: [10, 10, 10, 10],
      filename: `${filename}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        logging: false,
        letterRendering: true,
        backgroundColor: '#ffffff',
        allowTaint: true,
        scrollX: 0,
        scrollY: 0
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait',
        compress: true
      },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    }

    console.log('Generating PDF from element:', mainContent)
    console.log('Element dimensions:', {
      width: mainContent.offsetWidth,
      height: mainContent.offsetHeight,
      scrollWidth: mainContent.scrollWidth,
      scrollHeight: mainContent.scrollHeight
    })
    
    // Generate and download PDF
    await html2pdf()
      .set(opt)
      .from(mainContent)
      .save()

    console.log('PDF generated successfully')

    // Remove remediation div if we added it
    if (remediationDiv && mainContent.contains(remediationDiv)) {
      mainContent.removeChild(remediationDiv)
    }

    // Restore navbar
    if (navbar && originalNavbarDisplay !== null) {
      navbar.style.display = originalNavbarDisplay
    } else if (navbar) {
      navbar.style.display = ''
    }

  } catch (error) {
    console.error('Error generating PDF:', error)
    alert('Errore durante il salvataggio del PDF: ' + (error.message || error))
    
    // Restore navbar in case of error
    const navbar = document.querySelector('header')
    if (navbar) {
      navbar.style.display = ''
    }
  }
}

