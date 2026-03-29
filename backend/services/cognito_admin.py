"""Cognito admin API (server-side IAM). Used for account deletion without OAuth aws.cognito.signin.user.admin scope."""

import logging
import os

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger(__name__)


def admin_delete_user(username: str) -> None:
    """
    Remove user from the Cognito User Pool. Requires IAM permission cognito-idp:AdminDeleteUser.
    Username must match the pool attribute (usually cognito:username from the ID token).
    """
    pool_id = (os.getenv('COGNITO_USER_POOL_ID') or '').strip()
    region = (os.getenv('COGNITO_REGION') or 'eu-west-1').strip()
    if not pool_id:
        raise RuntimeError('COGNITO_USER_POOL_ID is not set')
    un = (username or '').strip()
    if not un:
        raise ValueError('Cognito username is empty')

    client = boto3.client('cognito-idp', region_name=region)
    try:
        client.admin_delete_user(UserPoolId=pool_id, Username=un)
    except ClientError as e:
        code = (e.response.get('Error') or {}).get('Code', '')
        logger.warning('admin_delete_user failed code=%s user=%r', code, un[:32])
        raise
    except BotoCoreError as e:
        logger.warning('admin_delete_user boto core error: %s', e)
        raise
