import { Helmet } from 'react-helmet-async'
import { useTranslation } from 'react-i18next'

const BASE_URL = (import.meta.env.VITE_APP_URL || 'https://verigreen.ddns.net').replace(/\/$/, '')
const DEFAULT_OG_IMAGE = '/og-image.jpg'

function absoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return `${BASE_URL}${DEFAULT_OG_IMAGE}`
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${BASE_URL}${path}`
}

export default function SeoHead({
  title = 'VeriGreen | AI-Powered CSRD Compliance Auditing',
  description = 'AI-powered CSRD and Green Claims Directive compliance auditing. Scan sustainability reports, detect greenwashing, and get actionable remediation plans — all in one upload.',
  path = '/',
  image = DEFAULT_OG_IMAGE,
  keywords = null,
  jsonLd = null,
  robots = 'index, follow',
  hreflang = true,
}) {
  const { i18n } = useTranslation()
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  const imageUrl = absoluteUrl(image)
  const lang = (i18n.language || 'en').split('-')[0]
  const ogLocale = lang === 'it' ? 'it_IT' : 'en_US'
  const ogLocaleAlt = lang === 'it' ? 'en_US' : 'it_IT'

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      {keywords ? <meta name="keywords" content={keywords} /> : null}
      <meta name="robots" content={robots} />
      <link rel="canonical" href={url} />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="VeriGreen" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:locale" content={ogLocale} />
      <meta property="og:locale:alternate" content={ogLocaleAlt} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />

      {hreflang ? (
        <>
          <link rel="alternate" hrefLang="en" href={url} />
          <link rel="alternate" hrefLang="it" href={url} />
          <link rel="alternate" hrefLang="x-default" href={url} />
        </>
      ) : null}

      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </Helmet>
  )
}
