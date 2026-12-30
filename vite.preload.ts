import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin, Rollup } from 'vite'
import { ROUTE_TABLE } from './src/route-table'
import { STARTS } from './src/components/landing/content'
import { PRODUCT_SCREENS } from './src/components/landing/product-screens'
import { SUPABASE_URL } from './shared/constants/supabase'

type Chunk = Rollup.OutputChunk

const CLIENT = ['src/integrations/supabase/client.ts', 'src/toaster.tsx']
const RUNTIME = [...CLIENT, 'src/app-runtime.tsx']

const scenes = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'src/components/landing/hero-scene.json'), 'utf8'))
const layers = (kind: 'desktop' | 'portrait'): string[] =>
  scenes[kind].layers.filter((l: { rings?: number }) => !l.rings).map((l: { src: string }) => `/scenes/${l.src}`)

/** The largest image each public page opens with. */
const HERO_IMAGES: Record<string, string> = { '/brokers': '/scenes/terrain.webp' }
for (const o of STARTS) {
  const screen = PRODUCT_SCREENS[o.id]
  if (screen) HERO_IMAGES[o.page] = screen.wide.src
}

/*
 * Runs in the page before any script has downloaded. It starts fetching the
 * code and opening image of the current route, so they arrive alongside the
 * entry instead of after it. Signed-in visitors who open the homepage go on
 * to the dashboard, so that is fetched for them.
 */
const boot = `function(d){
var add=function(rel,href,cors,high){var l=document.createElement('link');l.rel=rel;l.href=href;if(cors)l.crossOrigin='';if(rel==='preload')l.as='image';if(high)l.setAttribute('fetchpriority','high');document.head.appendChild(l)};
var signedIn=/access_token|[?&#]code=/.test(location.search+location.hash);
try{signedIn=signedIn||localStorage.getItem(d.key)!==null}catch(e){signedIn=true};
var p=location.pathname;
if(signedIn&&p==='/')p='/dashboard';
var r=d.routes.find(function(r){return new RegExp('^'+r[0]+'/?$','i').test(p)});
if(!r)return;
if(r[2]||signedIn)add('preconnect',d.api,true);
r[1].forEach(function(i){add('modulepreload','/assets/'+d.files[i],true)});
if(p==='/'||p==='/about'){d.hero[matchMedia('(max-width: 860px) and (max-aspect-ratio: 1/1)').matches?1:0].forEach(function(s){add('preload',s)})}
else if(d.images[p])add('preload',d.images[p],false,true);
}`

export function preloadRoute(): Plugin {
  let root = ''
  return {
    name: 'savannafx:preload-route',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html
        const chunks = Object.values(ctx.bundle).filter((c): c is Chunk => c.type === 'chunk')
        const byFile = new Map(chunks.map((c) => [c.fileName, c]))
        const byModule = new Map<string, Chunk>()
        for (const c of chunks) for (const id of Object.keys(c.modules)) byModule.set(path.relative(root, id).split(path.sep).join('/'), c)

        const closure = (start: (Chunk | undefined)[], seen = new Set<string>()) => {
          const visit = (c?: Chunk) => {
            if (!c || seen.has(c.fileName)) return
            seen.add(c.fileName)
            c.imports.forEach((f) => visit(byFile.get(f)))
          }
          start.forEach(visit)
          return seen
        }
        const entry = closure(chunks.filter((c) => c.isEntry))

        const files: string[] = []
        const index = (f: string) => {
          const name = f.replace(/^assets\//, '')
          const i = files.indexOf(name)
          return i < 0 ? files.push(name) - 1 : i
        }
        const routes = ROUTE_TABLE.filter(([p]) => p !== '*').map(([p, module, kind]) => {
          if (!byModule.has(module)) throw new Error(`Route ${p} points at ${module}, which is not in the bundle`)
          const deps = kind === 'site' ? [] : kind === 'auth' ? CLIENT : RUNTIME
          const need = closure([...deps, module].map((m) => byModule.get(m)))
          const list = [...need].filter((f) => !entry.has(f)).map(index)
          return [p.replace(/:\w+/g, '[^/]+'), list, kind === 'site' ? 0 : 1]
        })

        const data = {
          files,
          routes,
          api: SUPABASE_URL,
          key: `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`,
          hero: [layers('desktop'), layers('portrait')],
          images: HERO_IMAGES,
        }
        const code = `try{(${boot})(${JSON.stringify(data)})}catch(e){}`
        // Fails the build on a syntax error in the inline script.
        new Function(code)
        const script = `<script>${code}</script>`
        // Body and heading weights are on every first screen.
        const fonts = Object.keys(ctx.bundle)
          .filter((f) => /-latin-(400|800)-normal-[^/]*\.woff2$/.test(f))
          .map((f) => `<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin>`)
        // Ahead of the stylesheet, which would otherwise hold the script back.
        const at = html.includes('<script type="module"') ? '<script type="module"' : '</head>'
        // Lets an open tab tell that a newer build has been deployed.
        const build = createHash('sha256').update([html, script, ...Object.keys(ctx.bundle).sort()].join()).digest('hex').slice(0, 12)
        const stamp = `<meta name="build" content="${build}">`
        return html.replace(at, () => `${[stamp, script, ...fonts, at].join('\n    ')}`)
      },
    },
  }
}
