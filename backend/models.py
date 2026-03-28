import uuid
from datetime import datetime, timezone
from database import db


class UploadQuotaLog(db.Model):
    """One row per document upload (UTC day quota). Rows are never deleted — deleting an audit does not restore daily quota."""

    __tablename__ = 'upload_quota_log'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_sub = db.Column(db.String(255), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class User(db.Model):
    """User limits (document_limit, scans_limit). Created on first use; default Free tier."""
    __tablename__ = 'users'

    user_sub = db.Column(db.String(255), primary_key=True)
    document_limit = db.Column(db.Integer, nullable=False, default=3)
    scans_limit = db.Column(db.Integer, nullable=False, default=3)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                          onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'documentLimit': self.document_limit,
            'scansLimit': self.scans_limit,
        }


class Audit(db.Model):
    __tablename__ = 'audits'

    id = db.Column(db.Integer, primary_key=True)
    uuid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: str(uuid.uuid4()))
    user_sub = db.Column(db.String(255), nullable=False, index=True)
    user_email = db.Column(db.String(255))
    company_name = db.Column(db.String(255), nullable=False)
    industry = db.Column(db.String(255), nullable=False)
    turnover = db.Column(db.Float, default=0)
    file_name = db.Column(db.String(255))
    file_pages = db.Column(db.Integer)
    confidence_score = db.Column(db.Float)
    risk_level = db.Column(db.String(20))
    # pending | processing | completed | failed
    status = db.Column(db.String(32), nullable=False, default='completed')
    processing_error = db.Column(db.Text)
    artifact_path = db.Column(db.String(512))
    analysis_language = db.Column(db.String(10), nullable=False, default='en')
    results = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                           onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self, include_results=True):
        """Convert audit to dictionary for JSON serialization."""
        data = {
            'id': self.id,
            'uuid': self.uuid,
            'companyName': self.company_name,
            'industry': self.industry,
            'turnover': self.turnover,
            'fileName': self.file_name,
            'filePages': self.file_pages,
            'confidenceScore': self.confidence_score,
            'riskLevel': self.risk_level,
            'status': self.status or 'completed',
            'processingError': self.processing_error,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_results:
            data['results'] = self.results
        return data

    def to_summary(self, include_results=True):
        """Light version for listing (no full results). Set include_results=False to avoid loading results column."""
        remediation_count = 0
        greenwashing_detected = False
        st = self.status or 'completed'
        if include_results and self.results and st == 'completed':
            results = self.results if isinstance(self.results, dict) else {}
            greenwashing = results.get('greenwashing') or {}
            if isinstance(greenwashing, dict):
                greenwashing_detected = greenwashing.get('greenwashingRiskSignalsDetected', False)
            remediation_plan = results.get('remediationPlan') or []
            if isinstance(remediation_plan, list):
                remediation_count = len(remediation_plan)

        return {
            'id': self.id,
            'uuid': self.uuid or '',
            'companyName': self.company_name or '',
            'industry': self.industry or '',
            'turnover': self.turnover if self.turnover is not None else 0,
            'fileName': self.file_name or '',
            'filePages': self.file_pages,
            'confidenceScore': self.confidence_score,
            'riskLevel': self.risk_level or ('pending' if st in ('pending', 'processing') else 'medium'),
            'status': st,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'remediationCount': remediation_count,
            'greenwashingDetected': greenwashing_detected,
        }

    def __repr__(self):
        return f'<Audit {self.id}: {self.company_name} ({self.risk_level})>'
