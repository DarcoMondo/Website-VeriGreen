/**
 * Calculate SECRET_HASH for Cognito operations using Web Crypto API
 * SECRET_HASH = HMAC_SHA256(username + clientId, clientSecret)
 * 
 * NOTE: For SPA applications, AWS Cognito recommends NOT using a client secret.
 * If your App Client has a client secret, consider removing it or creating a new
 * App Client without a client secret.
 */
export async function calculateSecretHash(username, clientId, clientSecret) {
  if (!clientSecret) {
    return null // No secret hash needed if no client secret
  }
  
  const message = username + clientId
  const encoder = new TextEncoder()
  const keyData = encoder.encode(clientSecret)
  const messageData = encoder.encode(message)
  
  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  
  const signature = await crypto.subtle.sign('HMAC', key, messageData)
  const hashArray = Array.from(new Uint8Array(signature))
  const hashBase64 = btoa(String.fromCharCode(...hashArray))
  
  return hashBase64
}

/**
 * Google (federated) users have no local Cognito password — ChangePassword does not apply.
 * Detects Hosted UI / Google IdP via `identities` claim or default `Google_*` username prefix.
 */
export function isGoogleFederatedFromIdTokenPayload(decoded) {
  if (!decoded || typeof decoded !== 'object') return false
  const username = String(decoded['cognito:username'] || '')
  if (/^Google_/i.test(username)) return true
  let identities = decoded.identities
  if (typeof identities === 'string') {
    try {
      identities = JSON.parse(identities)
    } catch {
      identities = null
    }
  }
  if (!Array.isArray(identities)) return false
  return identities.some((id) => {
    const p = String(id?.providerName || id?.providerType || '').toLowerCase()
    return p === 'google'
  })
}

/** Normalised user fields from Cognito ID token payload */
export function userFromIdTokenPayload(decoded) {
  return {
    username: decoded['cognito:username'] || decoded.email,
    email: decoded.email,
    sub: decoded.sub,
    isGoogleFederated: isGoogleFederatedFromIdTokenPayload(decoded),
  }
}
