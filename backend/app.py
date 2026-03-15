import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
from services.auditor_service import AuditorService
from services.pdf_extractor import PDFExtractor
from middleware.auth import require_auth

# Load environment variables from .env file in project root
# Try multiple paths to find .env file
env_paths = [
    os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'),  # Project root
    os.path.join(os.path.dirname(__file__), '.env'),  # Backend directory
    '.env'  # Current directory
]

env_loaded = False
for env_path in env_paths:
    if os.path.exists(env_path):
        load_dotenv(env_path)
        env_loaded = True
        break

if not env_loaded:
    load_dotenv()  # Fallback to default behavior

app = Flask(__name__)
CORS(app, origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://greenwashscanner.hopto.org",
    "http://greenwashscanner.hopto.org",
], allow_headers=["Content-Type", "Authorization"])

UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf'}

# Get absolute path for upload folder
UPLOAD_FOLDER_ABS = os.path.abspath(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER_ABS
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB max file size

# Create upload directory if it doesn't exist
os.makedirs(UPLOAD_FOLDER_ABS, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "healthy"}), 200

@app.route('/api/upload', methods=['POST'])
@require_auth
def upload_file():
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        company_name = request.form.get('companyName', '')
        industry = request.form.get('industry', '')
        turnover = request.form.get('turnover', '0')
        
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not allowed_file(file.filename):
            return jsonify({"error": "Only PDF files are allowed"}), 400
        
        # Check file size from Content-Length header if available
        content_length = request.content_length
        max_size = 100 * 1024 * 1024  # 100MB
        if content_length and content_length > max_size:
            return jsonify({"error": f"File size ({content_length / 1024 / 1024:.2f}MB) exceeds maximum allowed size (100MB)"}), 413
        
        if not company_name or not industry:
            return jsonify({"error": "Company name and industry are required"}), 400
        
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        
        # Ensure directory exists before saving
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
        
        file.save(filepath)
        
        # Extract text from PDF
        pdf_extractor = PDFExtractor()
        extracted_text = pdf_extractor.extract_text(filepath)
        
        if not extracted_text:
            return jsonify({"error": "Could not extract text from PDF"}), 400
        
        # Initialize auditor service
        auditor = AuditorService()
        
        # Run audit
        audit_result = auditor.run_audit(
            company_name=company_name,
            industry=industry,
            turnover=float(turnover) if turnover else 0,
            pdf_text=extracted_text
        )
        
        # Clean up uploaded file
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except Exception:
                pass
        
        return jsonify(audit_result), 200
        
    except Exception as e:
        error_msg = str(e)
        # Handle specific Werkzeug exceptions
        if '413' in error_msg or 'Request Entity Too Large' in error_msg:
            return jsonify({"error": "File too large. Maximum size is 100MB."}), 413
        return jsonify({"error": error_msg}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

