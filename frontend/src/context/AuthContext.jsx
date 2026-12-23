import { createContext, useContext, useEffect, useState } from 'react'
import { AuthenticationDetails, CognitoUser, CognitoUserAttribute } from 'amazon-cognito-identity-js'
import { userPool } from '../config/cognito.js'

// Amazon Cognito authentication (amazon-cognito-identity-js): registration, email
// verification, login, password reset and session handling (tokens + refresh).
const AuthContext = createContext(null)

const cognitoUserFor = (email) => new CognitoUser({ Username: email.trim().toLowerCase(), Pool: userPool })

// Wrap the SDK's callback style into Promises
const call = (fn) => new Promise((resolve, reject) => fn((err, res) => (err ? reject(err) : resolve(res))))

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // { email }
  const [loading, setLoading] = useState(true)

  // Restore a previous session (tokens are kept in localStorage by the SDK)
  useEffect(() => {
    const current = userPool?.getCurrentUser()
    if (!current) {
      setLoading(false)
      return
    }
    current.getSession((err, session) => {
      if (!err && session?.isValid()) setUser({ email: session.getIdToken().payload.email })
      setLoading(false)
    })
  }, [])

  function signIn(email, password) {
    const cognitoUser = cognitoUserFor(email)
    const authenticationDetails = new AuthenticationDetails({ Username: email.trim().toLowerCase(), Password: password })
    return new Promise((resolve, reject) => {
      cognitoUser.authenticateUser(authenticationDetails, {
        onSuccess: (result) => {
          const idToken = result.getIdToken()
          setUser({ email: idToken.payload.email })
          resolve(idToken.getJwtToken())
        },
        onFailure: reject,
      })
    })
  }

  function signUp(email, password) {
    const attributes = [new CognitoUserAttribute({ Name: 'email', Value: email.trim().toLowerCase() })]
    return call((cb) => userPool.signUp(email.trim().toLowerCase(), password, attributes, null, cb))
  }

  const confirmSignUp = (email, code) => call((cb) => cognitoUserFor(email).confirmRegistration(code.trim(), true, cb))
  const resendCode = (email) => call((cb) => cognitoUserFor(email).resendConfirmationCode(cb))

  function forgotPassword(email) {
    return new Promise((resolve, reject) => {
      cognitoUserFor(email).forgotPassword({ onSuccess: resolve, onFailure: reject, inputVerificationCode: resolve })
    })
  }

  function confirmNewPassword(email, code, newPassword) {
    return new Promise((resolve, reject) => {
      cognitoUserFor(email).confirmPassword(code.trim(), newPassword, { onSuccess: resolve, onFailure: reject })
    })
  }

  function signOut() {
    userPool?.getCurrentUser()?.signOut()
    setUser(null)
  }

  // Current ID token for API requests; getSession() refreshes it with the refresh token if expired
  function getIdToken() {
    const current = userPool?.getCurrentUser()
    if (!current) return Promise.reject(new Error('Not signed in'))
    return call((cb) => current.getSession(cb)).then((session) => session.getIdToken().getJwtToken())
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, confirmSignUp, resendCode, forgotPassword, confirmNewPassword, signOut, getIdToken }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
