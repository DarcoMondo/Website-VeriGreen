import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Shield, AlertTriangle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { exchangeCodeForTokens, consumePostLoginPath } from '../utils/cognitoHostedUi'
import AuthNav from '../components/AuthNav'
import SeoHead from '../components/SeoHead'

/** Dedupe OAuth code exchange when React Strict Mode runs effects twice (dev). */
const oauthExchangeByCode = new Map()

export default function AuthCallbackPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { applyOAuthTokens } = useAuth()
  const [error, setError] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const err = params.get('error')
    const desc = params.get('error_description')
    const code = params.get('code')
    const state = params.get('state')

    if (err) {
      const msg = desc ? desc.replace(/\+/g, ' ') : err
      setError(msg)
      return
    }

    if (!code || !state) {
      setError(t('auth.callbackMissingParams'))
      return
    }

    let cancelled = false

    let chain = oauthExchangeByCode.get(code)
    if (!chain) {
      chain = exchangeCodeForTokens(code, state)
        .then((tokens) => applyOAuthTokens(tokens))
        .finally(() => {
          oauthExchangeByCode.delete(code)
        })
      oauthExchangeByCode.set(code, chain)
    }

    chain
      .then(() => {
        if (!cancelled) navigate(consumePostLoginPath(), { replace: true })
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || t('auth.callbackError'))
      })

    return () => {
      cancelled = true
    }
  }, [applyOAuthTokens, navigate, t])

  return (
    <>
      <SeoHead
        path="/auth/callback"
        title={t('seo.authCallback.title')}
        description={t('seo.authCallback.description')}
        robots="noindex, nofollow"
      />
      <div className="min-h-screen flex items-center justify-center p-4 pt-24 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 relative">
        <AuthNav />
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-emerald-600" />
          </div>
          {error ? (
            <div className="card text-left">
              <div className="flex items-start gap-3 text-red-700">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900 mb-1">{t('auth.callbackErrorTitle')}</p>
                  <p className="text-sm text-slate-600">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="mt-4 w-full btn-primary"
              >
                {t('auth.backToLogin')}
              </button>
            </div>
          ) : (
            <p className="text-slate-600 flex items-center justify-center gap-2">
              <span className="inline-block h-4 w-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              {t('auth.callbackWorking')}
            </p>
          )}
        </div>
      </div>
    </>
  )
}
