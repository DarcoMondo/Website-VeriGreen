import pdfplumber
import os
import logging

logger = logging.getLogger(__name__)

# Demo: prime 25 pagine, solo testo (niente tabelle = velocissimo)
MAX_TEXT_ONLY_PAGES = 25
MAX_CHARS = 25_000


class PDFExtractor:
    def extract_text(self, filepath):
        """Extract text from PDF."""
        try:
            if not os.path.exists(filepath):
                logger.error(f"File not found: {filepath}")
                return None, 0

            text = ""

            with pdfplumber.open(filepath) as pdf:
                page_count = len(pdf.pages)

                for i, page in enumerate(pdf.pages):
                    if i >= MAX_TEXT_ONLY_PAGES:
                        break
                    page_text = page.extract_text() or ""
                    text += page_text + "\n\n"
                    if len(text) >= MAX_CHARS:
                        break

            result = text.strip()
            if not result:
                return None, page_count

            logger.info(f"Extracted {len(result)} chars")
            return result, page_count


        except Exception as e:
            logger.error(f"PDF extraction error: {e}", exc_info=True)
            return None, 0
