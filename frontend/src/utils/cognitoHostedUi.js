import { COGNITO_CLIENT_ID, COGNITO_REGION } from '../config/cognito'

const STORAGE_VERIFIER = 'cognito_oauth_pkce_verifier'
const STORAGE_STATE = 'cognito_oauth_state'
const STORAGE_POST_LOGIN = 'cognito_oauth_post_login'

function base64UrlEncode(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let str = ''
  for (const b of bytes) str += String.fromCharCode(b)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function sha256(plain) {
  const data = new TextEncoder().encode(plain)
  return crypto.subtle.digest('SHA-256', data)
}

async function codeChallengeS256(verifier) {
  const hash = await sha256(verifier)
  return base64UrlEncode(hash)
}

function generateCodeVerifier() {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return base64UrlEncode(array)
}

function generateOAuthState() {
  const array = new Uint8Array(16)
  crypto.getRandomValues(array)
  return base64UrlEncode(array)
}

export function isCognitoHostedUiConfigured() {
  const custom = import.meta.env.VITE_COGNITO_HOSTED_UI_ORIGIN?.trim()
  const domain = import.meta.env.VITE_COGNITO_DOMAIN?.trim()
  return Boolean(custom || domain)
}

/**
 * Base URL for Hosted UI + /oauth2/token (no trailing slash).
 * Prefer VITE_COGNITO_HOSTED_UI_ORIGIN when Cognito uses a custom domain (hides *.amazoncognito.com in the bar).
 * Otherwise VITE_COGNITO_DOMAIN = pool prefix → https://{prefix}.auth.{region}.amazoncognito.com
 */
export function getHostedUiBaseUrl() {
  const custom = import.meta.env.VITE_COGNITO_HOSTED_UI_ORIGIN?.trim()
  if (custom) {
    return custom.replace(/\/+$/, '')
  }
  const domain = import.meta.env.VITE_COGNITO_DOMAIN?.trim()
  if (!domain) return null
  return `https://${domain}.auth.${COGNITO_REGION}.amazoncognito.com`
}

/**
 * Must match Cognito → App client → Hosted UI → Allowed callback URLs **exactly**.
 *
 * Default is site root WITH trailing slash (`https://origin/`) — this matches the common
 * CloudFront + Cognito setup (and avoids "RedirectUri is not registered" when only `/` is listed).
 * Override with VITE_COGNITO_REDIRECT_URI if you use e.g. `/auth/callback` only.
 */
export function getOAuthRedirectUri() {
  const fromEnv = import.meta.env.VITE_COGNITO_REDIRECT_URI?.trim()
  if (fromEnv) {
    return fromEnv
  }
  if (typeof window === 'undefined') {
    return ''
  }
  const origin = window.location.origin.replace(/\/+$/, '')
  return `${origin}/`
}

/** Cognito IdP name (Hosted UI), usually `Google` */
export function getGoogleIdentityProvider() {
  return import.meta.env.VITE_COGNITO_GOOGLE_PROVIDER?.trim() || 'Google'
}

export function consumePostLoginPath() {
  const p = sessionStorage.getItem(STORAGE_POST_LOGIN) || '/upload'
  sessionStorage.removeItem(STORAGE_POST_LOGIN)
  return p
}

/**
 * Redirects the browser to Cognito Hosted UI (Google IdP).
 */
export async function startGoogleHostedUiSignIn(postLoginPath = '/upload') {
  const base = getHostedUiBaseUrl()
  if (!base) {
    throw new Error(
      'Cognito Hosted UI not configured: set VITE_COGNITO_HOSTED_UI_ORIGIN or VITE_COGNITO_DOMAIN'
    )
  }
  const redirectUri = getOAuthRedirectUri()
  const verifier = generateCodeVerifier()
  const challenge = await codeChallengeS256(verifier)
  const state = generateOAuthState()

  sessionStorage.setItem(STORAGE_VERIFIER, verifier)
  sessionStorage.setItem(STORAGE_STATE, state)
  sessionStorage.setItem(STORAGE_POST_LOGIN, postLoginPath)

  // aws.cognito.signin.user.admin is required for Cognito DeleteUser (account deletion) with the access token.
  // Must also be enabled on the User Pool app client → Hosted UI → Allowed OAuth scopes.
  const oauthScopes =
    import.meta.env.VITE_COGNITO_OAUTH_SCOPES?.trim() ||
    'openid email profile aws.cognito.signin.user.admin'

  const params = new URLSearchParams({
    client_id: COGNITO_CLIENT_ID,
    response_type: 'code',
    scope: oauthScopes,
    redirect_uri: redirectUri,
    identity_provider: getGoogleIdentityProvider(),
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  })

  window.location.assign(`${base}/oauth2/authorize?${params.toString()}`)
}

export async function exchangeCodeForTokens(code, state) {
  const storedState = sessionStorage.getItem(STORAGE_STATE)
  const verifier = sessionStorage.getItem(STORAGE_VERIFIER)

  if (!storedState || storedState !== state) {
    throw new Error('Invalid or expired sign-in session. Please try again.')
  }
  if (!verifier) {
    throw new Error('Missing PKCE verifier. Please try again.')
  }

  const base = getHostedUiBaseUrl()
  if (!base) {
    throw new Error('Cognito Hosted UI not configured')
  }

  const redirectUri = getOAuthRedirectUri()
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: COGNITO_CLIENT_ID,
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  })

  const res = await fetch(`${base}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })

  sessionStorage.removeItem(STORAGE_STATE)
  sessionStorage.removeItem(STORAGE_VERIFIER)

  if (!res.ok) {
    let msg = await res.text()
    try {
      const j = JSON.parse(msg)
      msg = j.error_description || j.error || msg
    } catch {
      /* keep text */
    }
    throw new Error(msg || 'Could not complete sign-in')
  }

  return res.json()
}
