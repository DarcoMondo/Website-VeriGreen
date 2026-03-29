import os
import jwt
import requests
from functools import wraps
from flask import request, jsonify
from jwt import PyJWKClient
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Cognito User Pool configuration from environment variables
COGNITO_USER_POOL_ID = os.getenv('COGNITO_USER_POOL_ID', 'eu-west-1_bc6TsE1QK')
COGNITO_CLIENT_ID = os.getenv('COGNITO_CLIENT_ID', '2vjhb0pd3vmduifdu9tb54hpup')
COGNITO_REGION = os.getenv('COGNITO_REGION', 'eu-west-1')
COGNITO_ISSUER = f'https://cognito-idp.{COGNITO_REGION}.amazonaws.com/{COGNITO_USER_POOL_ID}'

# Initialize JWKS client
jwks_url = f'{COGNITO_ISSUER}/.well-known/jwks.json'
jwks_client = PyJWKClient(jwks_url)


def verify_token(token):
    """Verify JWT token from Cognito"""
    try:
        # Get the signing key from JWKS
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        
        # Decode and verify the token
        decoded_token = jwt.decode(
            token,
            signing_key.key,
            algorithms=['RS256'],
            audience=COGNITO_CLIENT_ID,  # Client ID from environment
            issuer=COGNITO_ISSUER
        )
        
        return decoded_token
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
    except Exception as e:
        print(f"Token verification error: {e}")
        return None


def require_auth(f):
    """Decorator to require authentication for a route"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        
        if not auth_header:
            return jsonify({"error": "Authorization header missing"}), 401
        
        try:
            token = auth_header.split(' ')[1]  # Remove 'Bearer ' prefix
        except IndexError:
            return jsonify({"error": "Invalid authorization header format"}), 401
        
        decoded_token = verify_token(token)
        
        if not decoded_token:
            return jsonify({"error": "Invalid or expired token"}), 401
        
        # Add user info to request context
        cognito_username = decoded_token.get('cognito:username')
        email = decoded_token.get('email')
        request.user = {
            'sub': decoded_token.get('sub'),
            'email': email,
            'username': cognito_username or email,
            # Pool username for AdminDeleteUser (federated users need cognito:username, not sub)
            'cognito_username': cognito_username or email or decoded_token.get('sub'),
        }
        
        return f(*args, **kwargs)
    
    return decorated_function

