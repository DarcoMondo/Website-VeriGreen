import PyPDF2
import os

class PDFExtractor:
    def extract_text(self, filepath):
        """Extract text from PDF file."""
        try:
            if not os.path.exists(filepath):
                return None
            
            text = ""
            with open(filepath, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page in pdf_reader.pages:
                    text += page.extract_text() + "\n"
            return text.strip()
        except Exception:
            return None

