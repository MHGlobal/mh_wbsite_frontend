import fs from 'node:fs'
const assets={}
for (const path of ['marbarco.avif','LOGO BRANCO COMPLETO.png','destinos/Capetown.jpg','destinos/dubai.avif','destinos/Lisboa.avif','Imagem3.jpeg.jpg']){
 assets['/imagem/'+path]=fs.readFileSync('imagem/'+path).toString('base64')
}
const owner=fs.readFileSync('.openai/owner.sha256','utf8').trim()
if(!/^[a-f0-9]{64}$/.test(owner))throw Error('Missing owner configuration')
const page=fs.readFileSync('proposta-v2.html','utf8')
fs.appendFileSync('dist/server/index.js','\nconst OWNER='+JSON.stringify(owner)+', PAGE='+JSON.stringify(page)+', ASSETS='+JSON.stringify(assets)+';\n')
