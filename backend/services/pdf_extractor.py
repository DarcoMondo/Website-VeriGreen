"""Text extraction from sustainability-report PDFs.

Primary strategy: PyPDF2. Fallback: pdfplumber, which copes better with complex layouts
(tables, multi-column pages) and also pulls table rows out as plain text.
"""
import logging

import pdfplumber
import PyPDF2

logger = logging.getLogger(__name__)

# Below this many characters we assume PyPDF2 struggled with the layout.
MIN_USEFUL_CHARS = 500


def extract_text_from_pdf(pdf_path: str) -> str:
    try:
        with open(pdf_path, 'rb') as file:
            reader = PyPDF2.PdfReader(file)
            text = ""
            for page in reader.pages:
                text += (page.extract_text() or "") + "\n"
        if len(text.strip()) >= MIN_USEFUL_CHARS:
            return text.strip()
        logger.info("PyPDF2 returned little text, trying fallback")
        return max(text, extract_with_alternative_method(pdf_path), key=lambda t: len(t.strip())).strip()
    except Exception as e:
        # Fallback to alternative extraction methods
        logger.warning("PyPDF2 failed (%s), trying fallback", e)
        return extract_with_alternative_method(pdf_path).strip()


def extract_with_alternative_method(pdf_path: str) -> str:
    """pdfplumber fallback: page text plus table rows joined with ' | '."""
    try:
        parts = []
        with pdfplumber.open(pdf_path) as pdf:
            for i, page in enumerate(pdf.pages, start=1):
                parts.append(page.extract_text() or "")
                for table in page.extract_tables() or []:
                    rows = [" | ".join(str(c or "").strip() for c in row) for row in table if row]
                    if rows:
                        parts.append(f"[TABLE, page {i}]\n" + "\n".join(rows))
        return "\n\n".join(parts)
    except Exception as e:
        logger.error("pdfplumber extraction failed: %s", e)
        return ""


def count_pages(pdf_path: str) -> int:
    try:
        with open(pdf_path, 'rb') as file:
            return len(PyPDF2.PdfReader(file).pages)
    except Exception:
        return 0
