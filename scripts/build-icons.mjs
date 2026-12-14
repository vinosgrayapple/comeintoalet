import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
const svg = await readFile(new URL('../public/brand-mark.svg', import.meta.url),'utf8')
const browser = await chromium.launch({args:['--no-sandbox']})
try {
 const page = await browser.newPage()
 for (const [name,size,maskable] of [['icon-512',512,false],['icon-192',192,false],['apple-touch-icon',180,false],['maskable-512',512,true]]) {
  const png = await page.evaluate(async ({svg,size,maskable})=>{
   const image = new Image(); image.src = `data:image/svg+xml;base64,${btoa(svg)}`; await image.decode()
   const canvas = document.createElement('canvas'); canvas.width = canvas.height = size
   const context = canvas.getContext('2d')
   if(maskable) {context.fillStyle='#34d399'; context.fillRect(0,0,size,size)}
   const inset = maskable ? size/8 : 0
   context.drawImage(image,inset,inset,size-2*inset,size-2*inset)
   return canvas.toDataURL('image/png').split(',')[1]
  },{svg,size,maskable})
  await writeFile(new URL(`../public/icons/${name}.png`,import.meta.url),Buffer.from(png,'base64'))
 }
} finally {await browser.close()}
