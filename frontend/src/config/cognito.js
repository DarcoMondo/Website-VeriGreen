import { CognitoUserPool } from 'amazon-cognito-identity-js'

// Injected at build time from the root .env
export const cognitoConfig = {
  region: import.meta.env.COGNITO_REGION,
  userPoolId: import.meta.env.COGNITO_USER_POOL_ID,
  clientId: import.meta.env.COGNITO_CLIENT_ID,
}

export const isCognitoConfigured = Boolean(cognitoConfig.userPoolId && cognitoConfig.clientId)

export const userPool = isCognitoConfigured
  ? new CognitoUserPool({ UserPoolId: cognitoConfig.userPoolId, ClientId: cognitoConfig.clientId })
  : null
