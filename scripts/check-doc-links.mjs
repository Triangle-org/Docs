import {readFile, readdir, stat} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pagesDirectory = path.join(root, 'src/pages')
const publicDirectory = path.join(root, 'public')
const origin = 'https://triangle.localzet.com'
const failures = []

async function findFiles(directory, extension) {
    let entries = await readdir(directory, {withFileTypes: true})
    let files = []
    for (let entry of entries) {
        let entryPath = path.join(directory, entry.name)
        if (entry.isDirectory()) files.push(...await findFiles(entryPath, extension))
        else if (entry.isFile() && entry.name.endsWith(extension)) files.push(entryPath)
    }
    return files
}

function routeFor(file) {
    let relativePath = path.relative(pagesDirectory, file).split(path.sep).join('/')
    if (relativePath === 'index.mdx') return '/'
    return `/${relativePath.replace(/(?:\/)?index\.mdx$/, '').replace(/\.mdx$/, '')}`.replace(/\/$/, '')
}

let pages = await findFiles(pagesDirectory, '.mdx')
let routes = new Set(pages.map(routeFor))
let checkedLinks = 0

for (let file of pages) {
    let currentRoute = routeFor(file)
    let content = (await readFile(file, 'utf8')).replace(/```[\s\S]*?```/g, '')
    let pattern = /\[[^\]]+\]\(([^)]+)\)|\bhref\s*=\s*(["'])(.*?)\2/g

    for (let match of content.matchAll(pattern)) {
        let reference = (match[1] ?? match[3]).trim().split(/\s+/)[0]
        if (!reference || reference.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference)) continue
        reference = reference.replace(/^<|>$/g, '')

        let url
        try {
            url = new URL(reference, `${origin}${currentRoute}`)
        } catch {
            failures.push(`${file}: invalid link ${reference}`)
            continue
        }

        let route = decodeURIComponent(url.pathname)
        if (/\.[a-z0-9]{2,5}$/i.test(route)) {
            let asset = path.resolve(publicDirectory, `.${route}`)
            if (!asset.startsWith(publicDirectory + path.sep) || !(await stat(asset).catch(() => null))?.isFile()) {
                failures.push(`${file}: missing public asset ${reference}`)
            }
        } else if (!routes.has(route.replace(/\/$/, '') || '/')) {
            failures.push(`${file}: missing page route ${reference} -> ${route}`)
        }
        checkedLinks++
    }
}

let navigation = await readFile(path.join(root, 'src/components/Navigation.jsx'), 'utf8')
for (let match of navigation.matchAll(/href:\s*'([^']+)'/g)) {
    let route = match[1]
    if (!routes.has(route)) failures.push(`Navigation.jsx: missing page route ${route}`)
}

if (failures.length > 0) {
    console.error(failures.join('\n'))
    process.exitCode = 1
} else {
    console.log(`DOC_INTERNAL_LINKS=ok (${checkedLinks} MDX links; ${routes.size} routes)`)
}
