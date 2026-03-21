import { Helmet } from 'react-helmet-async'

const BASE_URL = import.meta.env.VITE_APP_URL || 'https://verigreen.ddns.net'

export default function SeoHead({
  title = 'VeriGreen | AI-Powered CSRD Compliance Auditing',
  description = 'AI-powered CSRD and Green Claims Directive compliance auditing. Scan sustainability reports, detect greenwashing, and get actionable remediation plans — all in one upload.',
  path = '/',
  jsonLd = null,
}) {
  const url = `${BASE_URL}${path}`

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  )
}
