FROM python:3.11-slim

WORKDIR /app

# System dependencies for pdfplumber (uses pdfminer.six)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Create uploads directory
RUN mkdir -p /app/uploads && chmod 755 /app/uploads

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "2", "--timeout", "600", "--preload", "--limit-request-line", "8190", "--limit-request-field_size", "8190", "-c", "gunicorn.conf.py", "app:app"]
