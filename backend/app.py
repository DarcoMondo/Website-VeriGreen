"""VeriGreen demo API.

GET  /api/health  health check + which integrations are configured (public)
POST /api/audit   multipart/form-data: file (PDF), companyName, industry, turnover
                  requires a Cognito ID token: Authorization: Bearer <token>
"""
import logging
import os
import tempfile

from flask import Flask, g, jsonify, request

from middleware.auth import COGNITO_USER_POOL_ID, require_auth
from services.auditor import AuditorService
from services.pdf_extractor import count_pages, extract_text_from_pdf

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("verigreen")

MAX_UPLOAD_MB = 100

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024
auditor = AuditorService()


def error(message: str, status: int):
    return jsonify({"error": message}), status


@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "model": auditor.model_name,
        "integrations": {
            "cognito": bool(COGNITO_USER_POOL_ID),
            "gemini": bool(auditor.google_api_key),
            "newsApi": bool(auditor.news_api_key),
            "wikipedia": True,
            "carbonInterface": bool(auditor.carbon_api_key),
        },
    })


@app.post("/api/audit")
@require_auth
def audit():
    file = request.files.get("file")
    company_name = (request.form.get("companyName") or "").strip()
    industry = (request.form.get("industry") or "").strip()

    if not file or not file.filename.lower().endswith(".pdf"):
        return error("Please upload a PDF file.", 400)
    if not company_name or not industry:
        return error("Company name and industry are required.", 400)
    try:
        turnover = float(request.form.get("turnover", "0"))
        if turnover <= 0:
            raise ValueError
    except ValueError:
        return error("Annual turnover must be a positive number (EUR).", 400)

    # 1. Save temporarily and extract text
    with tempfile.NamedTemporaryFile(suffix=".pdf") as tmp:
        file.save(tmp.name)
        pdf_text = extract_text_from_pdf(tmp.name)
        pages = count_pages(tmp.name)

    if len(pdf_text) < 200:
        return error("Could not extract enough text from this PDF (is it a scanned image?).", 422)
    logger.info("User %s | %r | %s chars, %s pages", g.user.get("email"), company_name, len(pdf_text), pages)

    # 2. External context (NewsAPI, Wikipedia, Carbon Interface) + 3. Gemini analysis
    try:
        result = auditor.run_audit(company_name, industry, turnover, pdf_text, pages)
    except Exception as e:
        logger.exception("AI analysis failed")
        return error(f"AI analysis failed: {e}", 502)

    return jsonify(result)


@app.errorhandler(413)
def too_large(_):
    return error(f"File too large (max {MAX_UPLOAD_MB} MB).", 413)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
