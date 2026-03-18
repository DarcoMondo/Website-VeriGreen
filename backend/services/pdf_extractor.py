import pdfplumber
import os
import logging

logger = logging.getLogger(__name__)

# Max pages for full extraction (text + tables)
MAX_FULL_PAGES = 20
# Max pages for text-only extraction (skip expensive table parsing)
MAX_TEXT_ONLY_PAGES = 40
# Max total characters to extract (no point extracting more than the prompt uses)
MAX_CHARS = 50_000


class PDFExtractor:
    def extract_text(self, filepath):
        """Extract text from PDF file using pdfplumber.

        Optimised for large reports:
        - First 20 pages: full text + table extraction
        - Pages 21-40: text only (tables are expensive)
        - Pages 41+: skipped (prompt only uses a subset anyway)
        """
        try:
            if not os.path.exists(filepath):
                logger.error(f"File not found: {filepath}")
                return None, 0

            text = ""
            page_count = 0

            with pdfplumber.open(filepath) as pdf:
                page_count = len(pdf.pages)
                pages_to_process = min(page_count, MAX_TEXT_ONLY_PAGES)
                logger.info(
                    f"PDF has {page_count} pages – will process {pages_to_process} "
                    f"(full extraction on first {min(page_count, MAX_FULL_PAGES)})"
                )

                for i, page in enumerate(pdf.pages):
                    if i >= MAX_TEXT_ONLY_PAGES:
                        break

                    # Extract regular text
                    page_text = page.extract_text() or ""

                    # Extract tables only for the first N pages (expensive operation)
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
                        except Exception as te:
                            logger.warning(f"Table extraction failed on page {i+1}: {te}")

                    # Combine text and tables
                    combined = page_text
                    if table_text:
                        combined += f"\n\n[TABLE DATA FROM PAGE {i + 1}]\n{table_text}"

                    text += combined + "\n\n"

                    # Early exit if we already have enough text
                    if len(text) >= MAX_CHARS:
                        logger.info(
                            f"Reached {MAX_CHARS} chars at page {i+1}, stopping extraction"
                        )
                        break

            result = text.strip()
            if not result:
                logger.warning("No text extracted from PDF")
                return None, page_count

            logger.info(f"Extracted {len(result)} characters from {page_count} pages")
            return result, page_count

        except Exception as e:
            logger.error(f"PDF extraction error: {e}", exc_info=True)
            return None, 0
