import pdfplumber
import os
import logging

logger = logging.getLogger(__name__)


class PDFExtractor:
    def extract_text(self, filepath):
        """Extract text from PDF file using pdfplumber (better than PyPDF2 for tables and layout)."""
        try:
            if not os.path.exists(filepath):
                logger.error(f"File not found: {filepath}")
                return None, 0

            text = ""
            page_count = 0

            with pdfplumber.open(filepath) as pdf:
                page_count = len(pdf.pages)
                logger.info(f"Processing PDF with {page_count} pages")

                for i, page in enumerate(pdf.pages):
                    # Extract regular text
                    page_text = page.extract_text() or ""

                    # Extract tables and format them
                    tables = page.extract_tables()
                    table_text = ""
                    if tables:
                        for table in tables:
                            for row in table:
                                if row:
                                    cleaned_row = [str(cell).strip() if cell else "" for cell in row]
                                    table_text += " | ".join(cleaned_row) + "\n"
                            table_text += "\n"

                    # Combine text and tables
                    combined = page_text
                    if table_text:
                        combined += f"\n\n[TABLE DATA FROM PAGE {i + 1}]\n{table_text}"

                    text += combined + "\n\n"

            result = text.strip()
            if not result:
                logger.warning("No text extracted from PDF")
                return None, page_count

            logger.info(f"Extracted {len(result)} characters from {page_count} pages")
            return result, page_count

        except Exception as e:
            logger.error(f"PDF extraction error: {e}", exc_info=True)
            return None, 0
