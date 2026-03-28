import { CognitoUserPool } from 'amazon-cognito-identity-js'

// Read from environment variables (must have VITE_ prefix for Vite)
const poolData = {
  UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || 'eu-west-1_bc6TsE1QK',
  ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID || '2vjhb0pd3vmduifdu9tb54hpup'
}

// NOTE: If your Cognito App Client has a client secret, you need to provide it here.
// However, AWS Cognito recommends NOT using a client secret for SPA applications.
// Consider removing the client secret from your Cognito App Client configuration.
// If you must use it, uncomment and set the client secret below:
// export const CLIENT_SECRET = import.meta.env.VITE_COGNITO_CLIENT_SECRET

export const userPool = new CognitoUserPool(poolData)

// Export for use in other files
export const COGNITO_CLIENT_ID = poolData.ClientId

/** AWS region for Cognito Hosted UI URLs */
export const COGNITO_REGION =
  import.meta.env.VITE_COGNITO_REGION?.trim() || 'eu-west-1'

