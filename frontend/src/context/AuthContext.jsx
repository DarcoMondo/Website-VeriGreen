import { createContext, useState, useEffect } from 'react'
import { CognitoUser, AuthenticationDetails } from 'amazon-cognito-identity-js'
import { userPool } from '../config/cognito'
import { jwtDecode } from 'jwt-decode'
import { calculateSecretHash } from '../utils/cognitoHelper'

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
            setUser({
              username: decoded['cognito:username'] || decoded.email,
              email: decoded.email,
              sub: decoded.sub
            })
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

  const signIn = async (username, password) => {
    try {
      // Check if we need to calculate SECRET_HASH
      // If CLIENT_SECRET is defined in config, calculate and add it
      let secretHash = null
      if (typeof window !== 'undefined' && window.COGNITO_CLIENT_SECRET) {
        secretHash = await calculateSecretHash(
          username,
          '2vjhb0pd3vmduifdu9tb54hpup',
          window.COGNITO_CLIENT_SECRET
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
            setUser({
              username: decoded['cognito:username'] || decoded.email,
              email: decoded.email,
              sub: decoded.sub
            })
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
      if (typeof window !== 'undefined' && window.COGNITO_CLIENT_SECRET) {
        secretHash = await calculateSecretHash(
          email,
          '2vjhb0pd3vmduifdu9tb54hpup',
          window.COGNITO_CLIENT_SECRET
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
      if (typeof window !== 'undefined' && window.COGNITO_CLIENT_SECRET) {
        secretHash = await calculateSecretHash(
          username,
          '2vjhb0pd3vmduifdu9tb54hpup',
          window.COGNITO_CLIENT_SECRET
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

  const getToken = () => {
    return token
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        confirmSignUp,
        signOut,
        getToken,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

