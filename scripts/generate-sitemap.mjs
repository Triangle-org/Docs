import {readdir, readFile, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pagesDirectory = path.join(root, 'src/pages')
const sitemapPath = path.join(root, 'public/sitemap.xml')
const origin = 'https://triangle.localzet.com'

async function findMdxFiles(directory) {
    let entries = await readdir(directory, {withFileTypes: true})
    let files = []

    for (let entry of entries) {
        let entryPath = path.join(directory, entry.name)
        if (entry.isDirectory()) {
            files.push(...await findMdxFiles(entryPath))
        } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
            files.push(entryPath)
        }
    }

    return files
}

function escapeXml(value) {
    return value.replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
    })[character])
}

let files = await findMdxFiles(pagesDirectory)
let routes = files.map((file) => {
    let relativePath = path.relative(pagesDirectory, file).split(path.sep).join('/')
    let route = relativePath === 'index.mdx'
        ? '/'
        : `/${relativePath.replace(/(?:\/)?index\.mdx$/, '').replace(/\.mdx$/, '')}`
    return route === '/' ? route : route.replace(/\/$/, '')
})

routes = [...new Set(routes)].sort((left, right) => left === '/' ? -1 : right === '/' ? 1 : left.localeCompare(right))

let xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map((route) => `  <url><loc>${escapeXml(`${origin}${route}`)}</loc></url>`),
    '</urlset>',
    '',
].join('\n')

if (process.argv.includes('--check')) {
    let existing = await readFile(sitemapPath, 'utf8').catch(() => '')
    if (existing !== xml) {
        console.error('public/sitemap.xml is stale; run npm run seo:generate.')
        process.exitCode = 1
    }
} else {
    await writeFile(sitemapPath, xml, 'utf8')
    console.log(`Generated sitemap.xml with ${routes.length} documentation routes.`)
}
