import Head from 'next/head'
import {Router, useRouter} from 'next/router'
import {MDXProvider} from '@mdx-js/react'

import {Layout} from '@/components/Layout'
import * as mdxComponents from '@/components/mdx'
import {useMobileNavigationStore} from '@/components/MobileNavigation'

import '@/styles/tailwind.css'
import 'focus-visible'
import Script from 'next/script'

function onRouteChange() {
    useMobileNavigationStore.getState().close()
}

Router.events.on('routeChangeStart', onRouteChange)
Router.events.on('hashChangeStart', onRouteChange)

export default function App({Component, pageProps}) {
    let router = useRouter()
    let pageHeading = pageProps.pageTitle ?? pageProps.title
    let pageTitle = router.pathname === '/'
        ? 'Triangle Framework — документация PHP-платформы на Localzet Server'
        : `${pageHeading ?? 'Документация'} — Triangle Framework`
    let description = pageProps.description
        ?? 'Документация Triangle Framework: Engine, компоненты и приложения на Localzet Server.'
    let canonicalPath = router.pathname === '/' ? '/' : router.pathname.replace(/\/$/, '')
    let canonicalUrl = `https://triangle.localzet.com${canonicalPath}`
    let structuredData = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Organization',
                '@id': 'https://www.localzet.com/#organization',
                name: 'Localzet Group',
                url: 'https://www.localzet.com/',
            },
            {
                '@type': 'WebSite',
                '@id': 'https://triangle.localzet.com/#website',
                name: 'Triangle Framework — документация',
                url: 'https://triangle.localzet.com/',
                inLanguage: 'ru',
                publisher: {'@id': 'https://www.localzet.com/#organization'},
            },
            ...(router.pathname === '/' ? [] : [{
                '@type': 'TechArticle',
                '@id': `${canonicalUrl}#article`,
                headline: pageHeading ?? pageTitle,
                description,
                url: canonicalUrl,
                inLanguage: 'ru',
                isPartOf: {'@id': 'https://triangle.localzet.com/#website'},
                publisher: {'@id': 'https://www.localzet.com/#organization'},
            }]),
        ],
    }).replace(/</g, '\\u003c')

    return (
        <>
            <Head>
                <meta charSet="utf-8"/>
                <meta name="robots" content="index,follow,max-image-preview:large"/>
                <title>{pageTitle}</title>
                <meta name="description" content={description}/>
                <meta name="viewport" content="width=device-width, initial-scale=1"/>

                {/* Open Graph */}
                <meta property="og:locale" content="ru_RU"/>
                <meta property="og:type" content="website"/>
                <meta property="og:url" content={canonicalUrl}/>
                <meta property="og:site_name" content="Triangle Framework — документация"/>
                <meta property="og:title" content={pageTitle}/>
                <meta property="og:description" content={description}/>
                <meta property="og:image" content="https://triangle.localzet.com/images/docs-dark@tinypng.1bbe175e.png"/>
                <meta property="og:image:type" content="image/png"/>
                <meta property="og:image:width" content="2880"/>
                <meta property="og:image:height" content="1232"/>
                <meta property="og:image:alt" content="Triangle Framework — официальная документация"/>

                {/* Twitter Card */}
                <meta name="twitter:card" content="summary_large_image"/>
                <meta name="twitter:site" content="@localzet"/>
                <meta name="twitter:url" content={canonicalUrl}/>
                <meta name="twitter:title" content={pageTitle}/>
                <meta name="twitter:description" content={description}/>
                <meta name="twitter:image" content="https://triangle.localzet.com/images/docs-dark@tinypng.1bbe175e.png"/>
                <meta name="twitter:image:alt" content="Triangle Framework — официальная документация"/>

                {/* Project identity */}
                <meta name="copyright" content="Localzet Group"/>
                <meta name="application-name" content="Triangle Framework"/>

                {/* Theme */}
                <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#18181b"/>
                <meta name="theme-color" media="(prefers-color-scheme: light)" content="#E6E7E8"/>

                {/* Icons and Links */}
                <link rel="icon" type="image/png" href="/favicon.png"/>
                <link rel="canonical" href={canonicalUrl}/>
                <script type="application/ld+json" dangerouslySetInnerHTML={{__html: structuredData}}/>
            </Head>
            <Script defer src="https://analytics.localzet.com/pixel/joP83rnONf3Wofx6"
                    data-ignore-dnt="true"/>

            <MDXProvider components={mdxComponents}>
                <Layout {...pageProps}>
                    <Component {...pageProps} />
                </Layout>
            </MDXProvider>
        </>
    )
}
