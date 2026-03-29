import { createContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  CognitoUser,
  AuthenticationDetails,
  CognitoUserSession,
  CognitoIdToken,
  CognitoAccessToken,
  CognitoRefreshToken,
} from 'amazon-cognito-identity-js'
import { userPool, COGNITO_CLIENT_ID } from '../config/cognito'
import { jwtDecode } from 'jwt-decode'
import { calculateSecretHash, userFromIdTokenPayload } from '../utils/cognitoHelper'
import {
  isCognitoHostedUiConfigured,
  startGoogleHostedUiSignIn,
} from '../utils/cognitoHostedUi'
import api from '../utils/axiosConfig'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState(null)

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      const cognitoUser = userPool.getCurrentUser()
      if (cognitoUser) {
        try {
          cognitoUser.getSession((err, session) => {
            if (err || !session.isValid()) {
              setUser(null)
              setToken(null)
              setLoading(false)
              return
            }
            const idToken = session.getIdToken().getJwtToken()
            const decoded = jwtDecode(idToken)
            setUser(userFromIdTokenPayload(decoded))
            setToken(idToken)
            setLoading(false)
          })
        } catch (error) {
          setUser(null)
          setToken(null)
          setLoading(false)
        }
      } else {
        setLoading(false)
      }
    }
    checkAuth()
  }, [])

  const applyOAuthTokens = useCallback((tokens) => {
    const idToken = tokens.id_token
    const accessToken = tokens.access_token
    const refreshToken = tokens.refresh_token
    if (!idToken || !accessToken) {
      return Promise.reject(new Error('Invalid sign-in response'))
    }
    const decoded = jwtDecode(idToken)
    const username = decoded['cognito:username']
    if (!username) {
      return Promise.reject(new Error('Invalid account token'))
    }

    const session = new CognitoUserSession({
      IdToken: new CognitoIdToken({ IdToken: idToken }),
      AccessToken: new CognitoAccessToken({ AccessToken: accessToken }),
      ...(refreshToken && {
        RefreshToken: new CognitoRefreshToken(refreshToken),
      }),
    })

    const cognitoUser = new CognitoUser({
      Username: username,
      Pool: userPool,
    })
    cognitoUser.setSignInUserSession(session)

    setUser(userFromIdTokenPayload(decoded))
    setToken(idToken)
    return Promise.resolve()
  }, [])

  const signInWithGoogle = useCallback(async (options = {}) => {
    if (!isCognitoHostedUiConfigured()) {
      throw new Error('Google sign-in is not configured')
    }
    const postLoginPath = options.postLoginPath ?? '/upload'
    await startGoogleHostedUiSignIn(postLoginPath)
  }, [])

  const hostedUiAvailable = useMemo(() => isCognitoHostedUiConfigured(), [])

  const signIn = async (username, password) => {
    try {
      // Check if we need to calculate SECRET_HASH
      // If CLIENT_SECRET is defined in config, calculate and add it
      let secretHash = null
      const clientSecret = import.meta.env.VITE_COGNITO_CLIENT_SECRET
      if (clientSecret) {
        secretHash = await calculateSecretHash(
          username,
          COGNITO_CLIENT_ID,
          clientSecret
        )
      }

      const authenticationDetails = new AuthenticationDetails({
        Username: username,
        Password: password,
        ...(secretHash && { SecretHash: secretHash })
      })

      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool
      })

      return new Promise((resolve, reject) => {
        cognitoUser.authenticateUser(authenticationDetails, {
          onSuccess: (result) => {
            const idToken = result.getIdToken().getJwtToken()
            const decoded = jwtDecode(idToken)
            setUser(userFromIdTokenPayload(decoded))
            setToken(idToken)
            resolve(result)
          },
          onFailure: (err) => {
            reject(err)
          }
        })
      })
    } catch (error) {
      return Promise.reject(error)
    }
  }

  const signUp = async (email, password, attributes = {}) => {
    try {
      // Check if we need to calculate SECRET_HASH
      let secretHash = null
      const clientSecret = import.meta.env.VITE_COGNITO_CLIENT_SECRET
      if (clientSecret) {
        secretHash = await calculateSecretHash(
          email,
          COGNITO_CLIENT_ID,
          clientSecret
        )
      }

      const attributeList = Object.keys(attributes).map(key => ({
        Name: key,
        Value: attributes[key]
      }))

      return new Promise((resolve, reject) => {
        userPool.signUp(
          email,
          password,
          attributeList,
          null,
          (err, result) => {
            if (err) {
              reject(err)
              return
            }
            resolve(result)
          },
          secretHash ? { SecretHash: secretHash } : undefined
        )
      })
    } catch (error) {
      return Promise.reject(error)
    }
  }

  const confirmSignUp = async (username, code) => {
    try {
      // Check if we need to calculate SECRET_HASH
      let secretHash = null
      const clientSecret = import.meta.env.VITE_COGNITO_CLIENT_SECRET
      if (clientSecret) {
        secretHash = await calculateSecretHash(
          username,
          COGNITO_CLIENT_ID,
          clientSecret
        )
      }

      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool
      })

      return new Promise((resolve, reject) => {
        cognitoUser.confirmRegistration(
          code,
          true,
          (err, result) => {
            if (err) {
              reject(err)
              return
            }
            resolve(result)
          },
          secretHash ? { SecretHash: secretHash } : undefined
        )
      })
    } catch (error) {
      return Promise.reject(error)
    }
  }

  const signOut = () => {
    const cognitoUser = userPool.getCurrentUser()
    if (cognitoUser) {
      cognitoUser.signOut()
    }
    setUser(null)
    setToken(null)
  }

  const changePassword = (oldPassword, newPassword) => {
    return new Promise((resolve, reject) => {
      const cognitoUser = userPool.getCurrentUser()
      if (!cognitoUser) {
        reject(new Error('User not authenticated'))
        return
      }

      cognitoUser.getSession((err, session) => {
        if (err || !session.isValid()) {
          reject(new Error('Invalid session'))
          return
        }

        cognitoUser.changePassword(oldPassword, newPassword, (err, result) => {
          if (err) {
            reject(err)
            return
          }
          resolve(result)
        })
      })
    })
  }

  /**
   * Deletes DB data + Cognito user via backend AdminDeleteUser (no client OAuth admin scope).
   * confirmationEmail must match the signed-in account email (case-insensitive).
   */
  const deleteAccount = async (confirmationEmail) => {
    const cognitoUser = userPool.getCurrentUser()
    if (!cognitoUser) {
      throw new Error('User not authenticated')
    }

    const expectedRaw = (user?.email || user?.username || '').trim()
    if (!expectedRaw) {
      throw new Error('NO_ACCOUNT_EMAIL')
    }
    const expected = expectedRaw.toLowerCase()
    const provided = (confirmationEmail || '').trim().toLowerCase()
    if (provided !== expected) {
      throw new Error('EMAIL_MISMATCH')
    }

    try {
      await api.delete('/api/account', {
        data: { confirmationEmail: confirmationEmail.trim() },
      })
    } catch (err) {
      const code = err?.response?.data?.code
      if (code === 'EMAIL_MISMATCH') throw new Error('EMAIL_MISMATCH')
      if (code === 'NO_ACCOUNT_EMAIL') throw new Error('NO_ACCOUNT_EMAIL')
      if (code === 'NO_COGNITO_USERNAME') throw new Error('NO_COGNITO_USERNAME')
      if (code === 'ADMIN_DELETE_DISABLED') throw new Error('ADMIN_DELETE_DISABLED')
      if (code === 'AWS_CREDENTIALS_MISSING') throw new Error('AWS_CREDENTIALS_MISSING')
      if (code === 'COGNITO_DELETE_FAILED') throw new Error('COGNITO_DELETE_FAILED')
      const msg = err?.response?.data?.error || err?.message || 'DELETE_FAILED'
      throw new Error(msg)
    }

    cognitoUser.signOut()
    setUser(null)
    setToken(null)
  }

  const forgotPassword = (username) => {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool
      })

      cognitoUser.forgotPassword({
        onSuccess: (result) => {
          resolve(result)
        },
        onFailure: (err) => {
          reject(err)
        }
      })
    })
  }

  const confirmPassword = (username, code, newPassword) => {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool
      })

      cognitoUser.confirmPassword(code, newPassword, {
        onSuccess: () => {
          resolve()
        },
        onFailure: (err) => {
          reject(err)
        }
      })
    })
  }

  const getToken = () => {
    return token
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signInWithGoogle,
        applyOAuthTokens,
        hostedUiAvailable,
        signUp,
        confirmSignUp,
        signOut,
        changePassword,
        deleteAccount,
        forgotPassword,
        confirmPassword,
        getToken,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

