import axios from 'axios'
import { userPool } from '../config/cognito'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001',
  timeout: 300000 // 5 min - AI analysis (Gemini) can take 2–3 min for large PDFs
})

// Add token to requests
api.interceptors.request.use(
  async (config) => {
    const cognitoUser = userPool.getCurrentUser()
    if (cognitoUser) {
      try {
        const session = await new Promise((resolve, reject) => {
          cognitoUser.getSession((err, session) => {
            if (err) reject(err)
            else resolve(session)
          })
        })
        
        if (session && session.isValid()) {
          const idToken = session.getIdToken().getJwtToken()
          config.headers.Authorization = `Bearer ${idToken}`
        }
      } catch (error) {
        console.error('Error getting session:', error)
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

export default api
