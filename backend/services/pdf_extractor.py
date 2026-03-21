import pdfplumber
import os
import logging

logger = logging.getLogger(__name__)

# Demo: analisi su prime 25 pagine (qualità + velocità). Non esporre all'utente.
MAX_FULL_PAGES = 15   # prime 15 con tabelle (dati strutturati)
MAX_TEXT_ONLY_PAGES = 25
MAX_CHARS = 45_000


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

                    table_text = ""
                    if i < MAX_FULL_PAGES:
                        try:
                            tables = page.extract_tables()
                            if tables:
                                for table in tables:
                                    for row in table:
                                        if row:
                                            cleaned_row = [
                                                str(cell).strip() if cell else ""
                                                for cell in row
                                            ]
                                            table_text += " | ".join(cleaned_row) + "\n"
                                    table_text += "\n"
                        except Exception:
                            pass

                    combined = page_text
                    if table_text:
                        combined += f"\n\n[TABLE DATA]\n{table_text}"
                    text += combined + "\n\n"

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
