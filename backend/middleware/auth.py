"""Amazon Cognito JWT verification.

The frontend signs users in with amazon-cognito-identity-js and sends the Cognito ID token as
`Authorization: Bearer <token>`. Here we verify its signature against the user pool's public
keys (JWKS endpoint), plus audience (app client id), issuer (user pool) and expiry.
"""
import os
from functools import wraps

import jwt
from flask import g, jsonify, request

COGNITO_REGION = os.getenv('COGNITO_REGION', 'eu-west-1')
COGNITO_USER_POOL_ID = os.getenv('COGNITO_USER_POOL_ID', '')
COGNITO_CLIENT_ID = os.getenv('COGNITO_CLIENT_ID', '')
COGNITO_ISSUER = f"https://cognito-idp.{COGNITO_REGION}.amazonaws.com/{COGNITO_USER_POOL_ID}"

# Public keys are fetched from Cognito's JWKS endpoint and cached by PyJWKClient
jwks_client = jwt.PyJWKClient(f"{COGNITO_ISSUER}/.well-known/jwks.json") if COGNITO_USER_POOL_ID else None


def verify_token(token):
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    decoded_token = jwt.decode(
        token,
        signing_key.key,
        algorithms=['RS256'],
        audience=COGNITO_CLIENT_ID,
        issuer=COGNITO_ISSUER,
    )
    if decoded_token.get('token_use') != 'id':
        raise jwt.InvalidTokenError('Expected a Cognito ID token')
    return decoded_token


def require_auth(view):
    """Decorator: reject the request unless it carries a valid Cognito ID token."""
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not jwks_client:
            return jsonify({'error': 'Cognito is not configured on the backend (COGNITO_USER_POOL_ID).'}), 500
        header = request.headers.get('Authorization', '')
        if not header.startswith('Bearer '):
            return jsonify({'error': 'Missing authentication token.'}), 401
        try:
            g.user = verify_token(header.split(' ', 1)[1])
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Session expired, please sign in again.'}), 401
        except Exception:
            return jsonify({'error': 'Invalid authentication token.'}), 401
        return view(*args, **kwargs)
    return wrapper
