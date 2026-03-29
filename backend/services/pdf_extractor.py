import pdfplumber
import os
import logging

logger = logging.getLogger(__name__)

# 0 = no limit (extract entire document). Override via env for safety on huge files.
def _env_int(name: str, default: int) -> int:
    try:
        v = os.getenv(name)
        if v is None or v.strip() == '':
            return default
        return int(v.strip())
    except (TypeError, ValueError):
        return default


class PDFExtractor:
    def extract_text(self, filepath, audit_id=None):
        """Extract text (and tables) from the full PDF unless env limits apply.

        Env:
        - PDF_MAX_PAGES: max pages to read (0 = all pages).
        - PDF_MAX_CHARS: stop after this many chars (0 = unlimited).
        - PDF_FULL_TABLE_PAGES: pages for which table extraction runs (0 = all pages).
        - PDF_LOG_EVERY_N_PAGES: log progress every N pages (0 = only start/end).
        """
        max_pages = _env_int('PDF_MAX_PAGES', 0)
        max_chars = _env_int('PDF_MAX_CHARS', 0)
        full_table_pages = _env_int('PDF_FULL_TABLE_PAGES', 0)
        log_every = _env_int('PDF_LOG_EVERY_N_PAGES', 10)

        ap = f"audit_id={audit_id} " if audit_id is not None else ""

        try:
            if not os.path.exists(filepath):
                logger.error("%sPDF extract | phase=open err=file_not_found path=%s", ap, filepath)
                return None, 0

            text = ""
            page_count = 0

            with pdfplumber.open(filepath) as pdf:
                page_count = len(pdf.pages)
                limit_pages = page_count if max_pages <= 0 else min(page_count, max_pages)
                logger.info(
                    "%sPDF extract | phase=open_ok total_pages=%s extracting_pages=%s tables_mode=%s",
                    ap,
                    page_count,
                    limit_pages,
                    "all" if full_table_pages <= 0 else f"first_{full_table_pages}",
                )

                for i, page in enumerate(pdf.pages):
                    if i >= limit_pages:
                        break

                    page_text = page.extract_text() or ""

                    table_text = ""
                    use_tables = full_table_pages <= 0 or i < full_table_pages
                    if use_tables:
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
                            logger.warning(
                                "%sPDF extract | phase=page_tables page=%s err=%s",
                                ap,
                                i + 1,
                                te,
                            )

                    combined = page_text
                    if table_text:
                        combined += f"\n\n[TABLE DATA FROM PAGE {i + 1}]\n{table_text}"

                    text += combined + "\n\n"

                    if max_chars > 0 and len(text) >= max_chars:
                        logger.info(
                            "%sPDF extract | phase=truncated reason=max_chars limit=%s at_page=%s",
                            ap,
                            max_chars,
                            i + 1,
                        )
                        break

                    if log_every > 0 and (i + 1) % log_every == 0:
                        logger.info(
                            "%sPDF extract | phase=progress page=%s/%s acc_chars=%s",
                            ap,
                            i + 1,
                            limit_pages,
                            len(text),
                        )

            result = text.strip()
            if not result:
                logger.warning(
                    "%sPDF extract | phase=done err=empty_text pdf_pages=%s",
                    ap,
                    page_count,
                )
                return None, page_count

            logger.info(
                "%sPDF extract | phase=done ok chars=%s pdf_pages=%s",
                ap,
                len(result),
                page_count,
            )
            return result, page_count

        except Exception as e:
            logger.error(
                "%sPDF extract | phase=fatal type=%s err=%s",
                ap,
                type(e).__name__,
                e,
                exc_info=True,
            )
            return None, 0
