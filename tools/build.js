import {build} from 'esbuild'
import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
const src=path=>read(path,'utf8')
const out=await build({entryPoints:['src/core/main.js'],bundle:true,minify:true,write:false,legalComments:'inline'})
const html=src('index.html').replace(/<link rel="stylesheet".*?>/,()=>`<style>${src('src/ui/style.css')}</style>`)
  .replace(/<script .*?<\/script>/,()=>`<script>${out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script><!--${src('vendor/LICENSE')}-->`)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/HollowSun.html',html)
