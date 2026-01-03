import { CognitoUserPool } from 'amazon-cognito-identity-js'

const poolData = {
  UserPoolId: 'eu-west-1_bc6TsE1QK',
  ClientId: '2vjhb0pd3vmduifdu9tb54hpup'
}

// NOTE: If your Cognito App Client has a client secret, you need to provide it here.
// However, AWS Cognito recommends NOT using a client secret for SPA applications.
// Consider removing the client secret from your Cognito App Client configuration.
// If you must use it, uncomment and set the client secret below:
// export const CLIENT_SECRET = 'your-client-secret-here'

export const userPool = new CognitoUserPool(poolData)

