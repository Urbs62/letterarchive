// Real browser smoke test, using Chrome's DevTools pipe; no npm dependencies.
import { withBrowserTestResources } from "./browser-test-resources.mjs";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

const root = process.cwd();
// This SPECIAL letter is already curated: compare exact source blocks, without reimport.
const mountedSource = await readFile('letters/1976/1976-05-xx/letter.md', 'utf8');
const mountedEol = mountedSource.includes('\r\n') ? '\r\n' : '\n';
const mountedEntry = JSON.parse(await readFile('letters.json', 'utf8')).letters.find(l => l.id === '1976-05-xx');
for (const [index, heading] of ['Framsida', 'Baksida', 'Sida 1', 'Sida 2'].entries()) {
  const marker = '## ' + heading + mountedEol + mountedEol;
  const start = mountedSource.indexOf(marker) + marker.length;
  const next = mountedEol + mountedEol + (index === 3 ? '# Sammanfattning' : '## ' + ['Baksida', 'Sida 1', 'Sida 2'][index]);
  assert.equal(mountedEntry.items[index].transcription, mountedSource.slice(start, mountedSource.indexOf(next, start)));
}

const server = createServer(async (request, response) => {
  const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const file = path.resolve(root, `.${name === "/" ? "/index.html" : name}`);
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  try {
    const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
    response.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await withBrowserTestResources(server, "continuous-reader.test", async ({ browser, profile }) => {
let counter = 0;
let buffer = "";
const pending = new Map();
browser.stdio[4].on("data", chunk => {
  buffer += chunk.toString();
  let end;
  while ((end = buffer.indexOf("\0")) >= 0) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  }
});
function cdp(method, params = {}, sessionId) {
  const id = ++counter;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`DevTools timeout: ${method}`)); }, 60000);
    pending.set(id, message => { clearTimeout(timer); message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message.result); });
    browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
}
 const {targetId}=await cdp('Target.createTarget',{url:`http://127.0.0.1:${server.address().port}/#brev/1975-08-27`});
 const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId);if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 for(let n=0;n<50&&!await evaluate(`!!document.querySelector('.continuous-reading')`);n++)await new Promise(r=>setTimeout(r,100));
 for(const width of [1280,390,320]) {
 await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600},sessionId);
 for(const id of ['1978-09-25','1978-07-25','1975-08-27','1974-09-17','1972-12-10','1971-01-31','1974-02-12','1974-02-19','1978-09-29','1974-03-05','1974-08-23','1975-05-29','1980-10-19','1975-07-22','1976-04-20','1976-05-xx','1976-08-07','1976-08-27','1976-09-xx','1977-03-29','1976-11-14','1976-12-27','1976-12-30','1977-01-18','1977-03-02']) {
 console.log(width,id,await evaluate(`(async()=>{
 const l=letters.find(l=>l.id==='${id}'),before=JSON.stringify(l);renderLetter(l);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const check=(v,m)=>{if(!v)throw Error(m)};
 check(!document.querySelector('.image-navigation'),'pagination removed');
 const pages=l.items.filter(i=>i.type==='page');
 const hasLayout=element=>element.getClientRects().length>0;
 const frames=[...document.querySelectorAll('.original-stage .original-frame')];
 check(frames.every(hasLayout)&&!hasLayout(document.querySelector('#transcription-panel')),'original mode visible on open');
 await Promise.all(frames.map(f=>f.querySelector('img').decode()));
 check(JSON.stringify(frames.map(f=>f.querySelector('img').getAttribute('src')))===JSON.stringify(pages.map(i=>i.image)),'original order');
 for(const f of frames){f.scrollIntoView({behavior:'instant',block:'center'});const y=scrollY;f.focus({preventScroll:true});f.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden,'lightbox');closeViewer();check(document.activeElement===f&&Math.abs(scrollY-y)<2,'lightbox scroll and focus');}
 document.querySelector('#transcription-tab').click();
 check(frames.every(frame=>!hasLayout(frame))&&hasLayout(document.querySelector('#transcription-panel')),'text tab hides originals');
 const textPages=l.id==='1978-09-29'?pages.filter(p=>p.transcription):pages;
 const visibleText=s=>l.id==='1976-09-xx'?s.replace(/\\*\\*([^*]+)\\*\\*/g,'$1'):l.id==='1975-08-27'?s.replace(/\\*\\*([^*]+)\\*\\*/g,'$1').replace(/\\*([^*\\n]+)\\*/g,'$1'):s;
 check(JSON.stringify([...document.querySelectorAll('.continuous-document .continuous-text-page')].map(page=>[...page.querySelectorAll('.transcription-text')].map(p=>p.textContent).join('')))===JSON.stringify(textPages.map(i=>visibleText(i.transcription))),'exact text');
 const headings=[...document.querySelectorAll('.continuous-document .continuous-text-page > h2')];check(headings.length===textPages.length&&headings.every((h,i)=>h.textContent===(l.id==='1978-09-29'?'Brevet i läsordning':textPages[i].label)&&getComputedStyle(h).fontSize==='12.8px'),'subtle reading labels in order');
 headings.forEach((h,i)=>check(h.parentElement.firstElementChild===h,'separator precedes page '+i));
 check([...document.querySelectorAll('.continuous-document .continuous-paragraph:not(.continuous-positioned)')].every(p=>getComputedStyle(p).whiteSpace==='normal'),'prose reflows');
 const descriptions=[...document.querySelectorAll('.continuous-document .item-description p')];check(JSON.stringify(descriptions.map(p=>p.textContent))===JSON.stringify(pages.filter(p=>p.description).map(p=>p.description)),'exact illustration descriptions');
 headings[headings.length-1].scrollIntoView({behavior:'instant',block:'center'});const y=scrollY;moveImage(1);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));check(Math.abs(scrollY-y)<2,'stable reading scroll');
 if(l.id==='1978-09-25') {
   check(pages.length===5 && frames.every(f=>f.querySelector('img').naturalWidth===1800),'five optimized originals');
   check([...document.querySelectorAll('.continuous-document .transcription-text')].every(t=>getComputedStyle(t).whiteSpace==='pre-wrap'),'preserved layout');
   const extras=l.items.filter(i=>i.type!=='page');
   const material=document.querySelector('#transcription-panel .continuous-material');
   material.open=true;
   check(material.textContent.includes('Dyster? Vem?') && material.textContent.includes('Tändsticksaskar'),'photo and attachments');
   check(document.documentElement.scrollWidth<=innerWidth,'expanded text fits');
   document.querySelector('#original-tab').click();
   const scans=document.querySelector('#original-panel .continuous-material');
   scans.open=true;
   const images=[...scans.querySelectorAll('img')];
   await Promise.all(images.map(i=>i.decode()));
   check(images.length===4 && images.every((i,n)=>i.getAttribute('src')===extras[n].image),'envelopes and attachments in order');
   check(document.documentElement.scrollWidth<=innerWidth,'expanded originals fit');
 }
 if(l.id==='1976-11-14') {
   check(pages.length===4&&frames.length===4,'four originals only');
   check([...document.querySelectorAll('.continuous-document .transcription-text')].every(p=>getComputedStyle(p).whiteSpace==='pre-wrap'),'manual line breaks preserved');
   const image=document.querySelector('.letter-view > .related-image');
   check(document.querySelector('#transcription-panel').nextElementSibling===image,'reference after whole letter');
   check(image.nextElementSibling.querySelector('summary').textContent==='Sammanfattning','reference before summary');
   check(image.querySelector('figcaption').textContent==='Telefunken Star Clock 101. Samma modell av klockradio som Urban fick av sina föräldrar på sin 14-årsdag den 13 november 1976. Bilden är en senare återfunnen referensbild, inte ett fotografi av Urbans egen radio.','exact reference caption');
   const button=image.querySelector('button');await image.querySelector('img').decode();button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();
   check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src').endsWith('related/telefunken-star-clock.png'),'reference lightbox');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'reference focus and scroll restored');
 }
 if(l.id==='1976-08-07'){check(pages.length===4,'four pages');check([...document.querySelectorAll('.continuous-document .transcription-text')].every(p=>getComputedStyle(p).whiteSpace==='pre-wrap'),'preserved manual line breaks');}
 const material=document.querySelector('#transcription-panel .continuous-material');material.open=true;check(material.querySelectorAll('.continuous-text-page').length===l.items.filter(i=>i.type!=='page').length,'envelope and other material');
 document.querySelector('#original-tab').click();const originals=document.querySelector('#original-panel .continuous-material');originals.open=true;await Promise.all([...originals.querySelectorAll('img')].map(i=>i.decode()));originals.querySelector('button').click();check(!viewer.hidden,'envelope enlargement');closeViewer();
 check(document.documentElement.scrollWidth<=innerWidth,'no overflow');check(JSON.stringify(l)===before,'unchanged data');

 if(l.id==='1977-01-18') {
   check(pages.length===5&&frames.length===5,'five consecutive originals');
   check(pages.every((p,i)=>p.page===i+1&&p.image.endsWith('/page-0'+(i+1)+'.jpg')),'original image mapping');
   check([...document.querySelectorAll('.continuous-document .transcription-text')].every(p=>getComputedStyle(p).whiteSpace==='pre-wrap')&&!document.querySelector('.continuous-document .continuous-paragraph'),'reviewed lines and spaces preserved');
   check(l.date==='1977-01-18'&&l.postmarked==='1977-01-18'&&!l.writtenDate&&l.senderAge===14,'archive date independent of diary entries');
   check(originals.querySelectorAll('img').length===2,'both envelope originals');
   check(JSON.stringify([...material.querySelectorAll('.transcription-text')].map(p=>p.textContent))===JSON.stringify(l.items.slice(0,2).map(i=>i.transcription)),'exact envelope text');
   for(const button of originals.querySelectorAll('button')){button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src')===button.querySelector('img').getAttribute('src'),'each envelope enlarges');closeViewer();}
 }
 if(l.id==='1976-12-30') {
   check(pages.length===32&&frames.length===32,'32 ordinary sheets in the main reader');
   check([...document.querySelectorAll('.continuous-document .transcription-text')].every(p=>getComputedStyle(p).whiteSpace==='pre-wrap')&&!document.querySelector('.continuous-document .continuous-paragraph'),'reviewed lists, headings and line breaks preserved');
   check(new Set(pages.map(p=>p.image)).size===32&&new Set(frames.map(f=>f.querySelector('img').getAttribute('src'))).size===32,'32 distinct sheet images without composite duplication');
   check(pages.every((p,i)=>p.page===i+1&&p.image.endsWith('/derived/sheet-'+String(i+1).padStart(2,'0')+'.webp')),'documentation page order and crop mapping');
   check(l.items.length===34&&l.items.filter(i=>i.type==='attachment').length===0&&originals.querySelectorAll('img').length===2,'sheets are not supplementary material');
   check(l.date==='1976-12-30'&&l.postmarked==='1976-12-30'&&!l.writtenDate&&l.senderAge===14,'confirmed metadata without invented writing date');
   check(pages[26].transcription.includes('piggelin')&&pages[31].transcription.includes('Kandidatidiaden:'),'six newly reviewed sheets retained last');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(sections.length===6,'summary and five concise archive sections');
   check(sections[0].querySelector('p').textContent===l.summary,'exact requested summary');
   const link=document.querySelector('.letter-view a[href="#brev/1976-unknown-canned-heat-puzzle"]');
   check(link&&link.textContent==='Hemmagjort Canned Heat-pussel','verified internal archive reference');
   check([...document.querySelectorAll('.continuous-document .transcription-text')].every(p=>!p.textContent.includes('Notering:')),'editorial notes separate from transcription');
   sections.forEach(s=>s.open=true);document.querySelector('#transcription-tab').click();
   check(document.documentElement.scrollWidth<=innerWidth,'all expanded notes fit viewport');
 }
 if(l.id==='1976-12-27') {
   check(pages.length===1&&frames.length===1,'one original page');
   check(l.date==='1976-12-27'&&l.postmarked==='1976-12-27'&&!l.writtenDate&&l.senderAge===14,'confirmed postmark without invented writing date');
   check(pages[0].transcription.includes('en karta av dessa')&&!pages[0].transcription.includes('**'),'plain source wording without editorial emphasis');
   check(originals.querySelectorAll('img').length===2,'two envelope originals');
   check(JSON.stringify([...material.querySelectorAll('.transcription-text')].map(p=>p.textContent))===JSON.stringify(l.items.filter(i=>i.type!=='page').map(i=>i.transcription)),'exact envelope texts');
   check(material.textContent.includes('Babyn simmar som en löja')&&material.textContent.includes('i sin nya fina blöja'),'confirmed envelope rhyme');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Platser']),'concise archive sections');
   check(sections[0].querySelector('p').textContent===l.summary,'exact requested summary');
   sections.forEach(s=>s.open=true);document.querySelector('#transcription-tab').click();
   check(document.documentElement.scrollWidth<=innerWidth,'expanded archive notes fit viewport');
 }
 if(l.id==='1978-07-25') {
   check(l.writtenDate==='1978-07-22'&&l.postmarked==='1978-07-25','written and postmarked dates');
   const body=document.querySelector('.continuous-document .transcription-text');
   check(pages.length===1&&body.textContent===pages[0].transcription&&getComputedStyle(body).whiteSpace==='pre-wrap','complete reviewed strip text');
   check(body.textContent.includes('1978-07-22')&&body.textContent.includes('1978-07-23'),'both writing dates');
   check(!document.querySelector('.continuous-paragraph'),'preserved narrow lines');
   document.querySelector('#original-tab').click();
   const scan=frames[0].querySelector('img'),rect=scan.getBoundingClientRect();
   check(scan.naturalWidth===7146&&scan.naturalHeight===3024,'unaltered full montage');
   check(Math.abs(rect.width/rect.height-scan.naturalWidth/scan.naturalHeight)<0.02&&getComputedStyle(scan).maxHeight==='none','full original aspect ratio');
   const attachments=l.items.filter(i=>i.type==='attachment');
   check(originals.querySelectorAll('img').length===5,'tube and three attachments in material');
   check(attachments.every((a,i)=>a.label==='Bilaga '+(i+1)&&a.image.endsWith('attachment-0'+(i+1)+'.jpg')),'attachment order');
   check(JSON.stringify([...material.querySelectorAll('.transcription-text')].slice(2).map(p=>p.textContent))===JSON.stringify(attachments.map(a=>a.transcription)),'attachment descriptions and transcriptions once');
   check(![...document.querySelectorAll('.letter-view > details')].some(s=>s.querySelector('summary').textContent==='Bilagor'),'no duplicate attachment section');
   for(const button of [...originals.querySelectorAll('button')].slice(2)) {
     button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;
     button.click();await viewerContent.querySelector('img').decode();
     check(!viewer.hidden&&viewerContent.querySelector('img').naturalWidth>=3024,'full resolution attachment viewer');
     closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'attachment focus and scroll restored');
   }
   document.querySelector('#transcription-tab').click();
   check(document.documentElement.scrollWidth<=innerWidth,'mobile text fits');
 }
 if(l.id==='1976-09-xx') {
   check(pages.length===12&&frames.length===12&&pages.every((p,i)=>p.page===i+1),'twelve physical pages');
   const text=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(text.every(p=>getComputedStyle(p).whiteSpace==='pre-wrap')&&!document.querySelector('.continuous-paragraph'),'manual whitespace retained');
   check(document.querySelectorAll('.continuous-document strong').length===7,'seven editorial writer labels');
   check([...document.querySelectorAll('.continuous-document strong')].every(s=>s.textContent.startsWith('[')&&s.textContent.endsWith(']')),'editorial brackets retained');
   check(JSON.stringify([...material.querySelectorAll('.transcription-text')].map(p=>p.textContent))===JSON.stringify(l.items.filter(i=>i.type!=='page').map(i=>i.transcription)),'two exact envelope blocks');
   check(l.date==='1976-09-xx'&&l.writtenDate==='1976-08-27'&&l.postmarked==='Okänt','uncertain date retained');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Platser','Djur']),'complete archive notes without source structure');
   sections.forEach(s=>s.open=true);document.querySelector('#transcription-tab').click();
   check(document.documentElement.scrollWidth<=innerWidth,'expanded notes no horizontal overflow');
 }
 if(l.id==='1976-08-27') {
   check(pages.length===8&&frames.length===8&&pages.every((p,i)=>p.page===i+1),'eight pages in registered order');
   const allText=[...document.querySelectorAll('.continuous-document .transcription-text'),...material.querySelectorAll('.transcription-text')];
   check(allText.length===10&&allText.every(p=>p.classList.contains('continuous-preserved')&&getComputedStyle(p).whiteSpace==='pre-wrap'),'all pages and envelope preserve whitespace');
   check(JSON.stringify([...material.querySelectorAll('.transcription-text')].map(p=>p.textContent))===JSON.stringify(l.items.filter(i=>i.type!=='page').map(i=>i.transcription)),'exact envelope text');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'no prose reflow');
   check(pages[0].transcription.includes('Nu är det Anita')&&pages[4].transcription.includes('Birgitta Johansson')&&pages[5].transcription.includes('Nu skriver Eva.'),'writer transitions retained');
   const photo=document.querySelector('.preserved-object'),sections=[...document.querySelectorAll('.letter-view > details')];
   check(!!photo&&photo.parentElement===document.querySelector('.letter-view')&&document.querySelector('#transcription-panel').nextElementSibling===photo,'historical photo after complete reader');
   check(photo.nextElementSibling===sections[0]&&JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Platser']),'photo before unchanged aftertext');
   check(photo.querySelector('p').textContent==='Urban med sin tävlingscykel, omkring 1975–1976. Fotot är från samma period som cykeltävlingarna Dubbeltrampen och Hortlax Cup, som omnämns i brevet.','exact historical caption');
   const button=photo.querySelector('button'),image=button.querySelector('img');await image.decode();
   check(image.getAttribute('src')==='letters/1976/1976-08-27/urban-tavlingscykel-ca-1975-1976.jpg','historical photograph image');
   document.querySelector('#transcription-tab').click();button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src')===image.getAttribute('src'),'historical photo lightbox');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'photo focus and scroll restoration');
   sections.forEach(s=>s.open=true);check(document.documentElement.scrollWidth<=innerWidth,'expanded photo and aftertext no overflow');
 }
 if(l.id==='1976-04-20') {
   check(pages.length===5&&frames.length===5,'five physical pages');
   const texts=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(texts.every((p,i)=>p.textContent===pages[i].transcription&&p.childNodes.length===1&&getComputedStyle(p).whiteSpace==='pre-wrap'),'reviewed lines and whitespace preserved');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'no prose reflow');
   const envelope=l.items.filter(i=>i.type.startsWith('envelope'));
   check(JSON.stringify(envelope.map(i=>i.type))===JSON.stringify(['envelope-front','envelope-back','envelope-inside']),'three envelope parts');
   check(JSON.stringify([...material.querySelectorAll('.transcription-text')].map(p=>p.textContent))===JSON.stringify(envelope.map(i=>i.transcription)),'exact envelope text');
   check(JSON.stringify([...material.querySelectorAll('.item-description p')].map(p=>p.textContent))===JSON.stringify(envelope.map(i=>i.description)),'exact envelope descriptions');
   check(JSON.stringify([...originals.querySelectorAll('img')].map(i=>i.getAttribute('src')))===JSON.stringify(envelope.map(i=>i.image)),'envelope image associations');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer']),'aftertext order');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext after letter');
   sections.forEach(s=>s.open=true);
   document.querySelector('#transcription-tab').click();
   check(document.documentElement.scrollWidth<=innerWidth,'expanded text no overflow');
 }
 if(l.id==='1975-07-22') {
   check(pages.length===2&&frames.length===2,'two physical pages');
   const texts=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(texts.length===2&&texts.every((p,i)=>p.textContent===pages[i].transcription&&p.childNodes.length===1&&getComputedStyle(p).whiteSpace==='pre-wrap'),'exact reviewed text, line breaks and spaces');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'numbered material bypasses prose reflow');
   check(texts[0].textContent.indexOf('Har just kommit hem från Boden.')<texts[0].textContent.indexOf('Klockan är nu 6 på morgon.'),'diary order retained');
   check(texts[1].textContent.includes('7 a) Hårdkokt ägg.\\n   b) Löskokt ägg.')&&texts[1].textContent.endsWith('P.S.\\nTjing.'),'indented numbered list and closing');
   check(descriptions.length===2&&descriptions[0].textContent.includes('förklaras på nästa sida')&&texts[1].textContent.includes('3. Frasses tass, underifrån.'),'illustrations and cross-page explanations');
   check(JSON.stringify([...material.querySelectorAll('h2')].map(h=>h.textContent))===JSON.stringify(['Kuvert framsida','Kuvert baksida']),'normal envelope UI');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Djur']),'aftertext order');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext after complete letter');
   check(sections[0].querySelector('p').textContent===l.summary&&l.summary.length<250,'concise exact summary');
   sections.slice(1).forEach((s,i)=>check(s.querySelector('p').textContent===sectionPlainText(l.sections.filter(s=>['Iakttagelser','Personer','Djur'].includes(s.title))[i].content),'exact aftertext'));
   check(!document.querySelector('.letter-additional-section')&&!/###|##|page-0|envelope-/.test(document.querySelector('.letter-view').textContent),'no raw Markdown or image filenames');
   sections.forEach(s=>s.open=true);descriptions.forEach(p=>p.closest('details').open=true);
   document.querySelector('#transcription-tab').click();check(document.documentElement.scrollWidth<=innerWidth,'expanded numbered descriptions and aftertext no overflow');
 }
 if(l.id==='1980-10-19') {
   check(l.date==='1980-10-19'&&l.from==='Ulf Sandlund'&&l.to==='Urban Sandlund','date and correspondents');
   check(pages.length===3&&pages.every((p,i)=>p.page===i+1&&p.image.endsWith('page-0'+(i+1)+'.jpeg')),'three JPEG originals');
   check(JSON.stringify([...originals.querySelectorAll('img')].map(i=>i.getAttribute('src')))===JSON.stringify(l.items.filter(i=>i.type!=='page').map(i=>i.image)),'envelope front and back order');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   for(const title of ['Sammanfattning','Iakttagelser','Personer','Platser']) {
     const section=sections.find(s=>s.querySelector('summary').textContent===title);
     check(!!section,'visible aftertext '+title);
     const source=title==='Sammanfattning'?l.summary:l.sections.find(s=>s.title===title).content;
     check(section.querySelector('p').textContent===sectionPlainText(source),'exact aftertext '+title);
   }
   check(l.writtenDate==='1980-10-15'&&l.postmarked==='1980-10-19','writing date and postmark');
   const attachments=l.items.filter(i=>i.type==='attachment');
   check(attachments.length===1&&attachments[0].image==='letters/1980/1980-10-19/attachments/attachment-01.jpeg','one linked attachment JPEG');
   check(material.querySelector('summary').textContent==='Kuvert och övrigt material'&&originals.querySelector('summary').textContent==='Kuvert och övrigt material','existing material disclosure');
   const attachmentText=[...material.querySelectorAll('.continuous-text-page')].find(p=>p.querySelector('h2').textContent==='Bilaga 1');
   check(attachmentText?.querySelector('.transcription-text').textContent===attachments[0].transcription,'exact attachment transcription inside material');
   check((document.querySelector('.letter-view').textContent.match(/Nr 100713/g)||[]).length===1,'attachment transcription appears once');
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Platser']),'no duplicate attachment aftertext');
   const attachmentButton=[...originals.querySelectorAll('button')].find(b=>b.querySelector('img')?.getAttribute('src')===attachments[0].image);
   check(!!attachmentButton,'attachment original inside material');
   attachmentButton.scrollIntoView({behavior:'instant',block:'center'});attachmentButton.focus({preventScroll:true});const attachmentY=scrollY;
   attachmentButton.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src')===attachments[0].image,'attachment enlargement');
   closeViewer();check(document.activeElement===attachmentButton&&Math.abs(scrollY-attachmentY)<2,'attachment focus and scroll restoration');
   sections.forEach(s=>s.open=true);check(document.documentElement.scrollWidth<=innerWidth,'expanded aftertext no overflow');
 }
 if(l.id==='1975-05-29') {
   check(pages.length===3&&frames.length===3,'three originals in registered order');
   document.querySelector('#transcription-tab').click();
   const texts=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(texts.length===3&&texts.every((p,i)=>p.textContent===pages[i].transcription&&p.childNodes.length===1&&getComputedStyle(p).whiteSpace==='pre-wrap'),'reviewed text and lines preserved without reflow');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'preservation path');
   check(texts[0].textContent.startsWith('24/5-61')&&texts[2].textContent.includes('P.S SKRIV SNART OCH FORT.  \\nP.S Flåt stilen  \\nP.S På torsdag far vi till Kemi på skolresa'),'original date, PS lines and spaces retained');
   check(!document.querySelector('.preserved-object'),'no new contextual image');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Djur']),'aftertext order including Animals');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext after complete letter and envelope');
   check(sections[0].querySelector('p').textContent===l.summary&&l.summary.length<300,'short exact summary');
   sections.slice(1).forEach((s,i)=>check(s.querySelector('p').textContent===l.sections[i].content,'analysis exact'));
   check(l.sections[0].content.split('\\n\\n').length===5,'five selective observations');
   check(l.sections[1].content.includes('Birgitta S')&&l.sections[1].content.includes('Mikael Johansson')&&l.sections[1].content.includes('Lasse Berghagen')&&l.sections[2].content.includes('Frasse'),'People and Animals retained');
   check(!document.querySelector('.letter-additional-section')&&!/##|Bild:/.test(document.querySelector('.letter-view').textContent),'no raw source structure');
   check(material.querySelectorAll('.continuous-text-page').length===2&&originals.querySelectorAll('.continuous-original-page').length===2,'normal envelope UI');
   check(material.textContent.includes('När Roger Moore')&&material.textContent.includes('Det kom man fråga sig'),'complete reviewed envelope text');
   sections.forEach(s=>s.open=true);check(document.documentElement.scrollWidth<=innerWidth,'expanded aftertext no document overflow');
 }
 if(l.id==='1974-08-23') {
   check(pages.length===3&&frames.length===3,'three physical pages');
   document.querySelector('#transcription-tab').click();
   const texts=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(texts.length===3&&texts.every((p,i)=>p.textContent===pages[i].transcription&&p.childNodes.length===1&&getComputedStyle(p).whiteSpace==='pre-wrap'),'reviewed pages untouched without reflow');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'SPECIAL path');
   check(texts[2].textContent.includes('OHEJDIÅFRAMIG  \\nTILLDIG\\nSKRIV SAKTA'),'reviewed graphical ending and spaces');
   const attachments=l.items.filter(i=>i.type==='attachment');check(attachments.length===3&&originals.querySelectorAll('.continuous-original-page').length===5,'attachments separate from pages');
   check(JSON.stringify([...originals.querySelectorAll('img')].slice(2).map(i=>i.getAttribute('src')))===JSON.stringify(attachments.map(i=>i.image)),'attachment image order');
   for(const button of [...originals.querySelectorAll('button')].slice(2)){document.querySelector('#original-tab').click();button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden,'attachment enlargement');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'attachment focus and scroll');}
   check(JSON.stringify([...material.querySelectorAll('.continuous-text-page')].slice(2).map(p=>p.querySelector('.transcription-text')?.textContent||''))===JSON.stringify(attachments.map(a=>a.transcription)),'attachment transcription preserved');
   const photo=document.querySelector('.preserved-object'),sections=[...document.querySelectorAll('.letter-view > details')];
   check(document.querySelectorAll('.preserved-object').length===1&&photo.parentElement===document.querySelector('.letter-view'),'one separate existing contextual card');
   check(document.querySelector('#transcription-panel').nextElementSibling===photo&&photo.nextElementSibling===sections[0],'camera follows complete shipment before analysis');
   check(photo.querySelector('h3').textContent==='Agfa Agfamatic'&&photo.querySelector('.preserved-object-content p').textContent==='Kameran som Urban skriver om i brevet, inköpt av hans föräldrar.','camera title and caption');
   const image=photo.querySelector('img');await image.decode();check(image.getAttribute('src')==='letters/1974/1974-08-23/agfamatic-camera.jpeg'&&image.getBoundingClientRect().width<=112,'supplied camera image and existing thumbnail sizing');
   const button=photo.querySelector('button');button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src')===image.getAttribute('src'),'camera enlargement');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'camera scroll and focus');
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer']),'aftertext order and no Places');
   check(l.summary.length<300&&sections[0].querySelector('p').textContent===l.summary,'concise exact summary');
   sections.slice(1).forEach((s,i)=>check(s.querySelector('p').textContent===l.sections[i].content,'aftertext exact'));
   check(!document.querySelector('.letter-additional-section')&&!/##|Bild:/.test(document.querySelector('.letter-view').textContent),'no raw archive structure');
   check(letters.filter(l=>l.type==='artifact'&&/agfamatic/i.test(JSON.stringify(l))).length===1,'one existing Agfamatic artifact');
   sections.forEach(s=>s.open=true);document.querySelector('#transcription-tab').click();check(document.documentElement.scrollWidth<=innerWidth,'full entry no document overflow');
 }
 if(l.id==='1974-03-05') {
   check(pages.length===2&&frames.length===2,'two registered originals');
   document.querySelector('#transcription-tab').click();
   const texts=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(texts.length===2&&texts.every((text,i)=>text.textContent===pages[i].transcription&&text.childNodes.length===1&&getComputedStyle(text).whiteSpace==='pre-wrap'),'reviewed text and line breaks preserved without reflow');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'SPECIAL bypasses paragraph splitting');
   const description=document.querySelector('.continuous-page-description');description.open=true;
   check(description.querySelector('p').textContent===pages[0].description&&getComputedStyle(description.querySelector('p')).whiteSpace==='pre-wrap','drawing description preserved exactly');
   check(description.textContent.includes('SKA FÖRESTÄLLA CATARINA ELLER BIRGITTA'),'drawing text intact');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer']),'current aftertext order and no Places');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext follows complete material');
   check(sections[0].querySelector('p').textContent===l.summary&&l.summary.length<300,'concise exact summary');
   sections.slice(1).forEach((s,i)=>check(s.querySelector('p').textContent===l.sections[i].content,'edited analysis presented exactly'));
   check(!document.querySelector('.letter-additional-section')&&!/##|Bild:/.test(document.querySelector('.letter-view').textContent),'no raw Markdown or archive structure');
   check(l.sections[1].content.split('\\n').length===5&&!/##/.test(l.sections[1].content)&&l.sections[1].content.includes('inte vilken Birgitta'),'concise People and unresolved Birgitta identity');
   sections.forEach(s=>s.open=true);
   check(document.documentElement.scrollWidth<=innerWidth,'expanded drawing and aftertext no overflow');
 }
 if(l.id==='1978-09-29') {
   check(pages.length===2&&frames.length===2&&pages[0].image.endsWith('page-01.jpeg')&&pages[1].image.endsWith('page-02.jpeg'),'two physical sheets only, registered order');
   document.querySelector('#transcription-tab').click();
   const text=document.querySelector('.continuous-document .transcription-text');
   check(text.childNodes.length===1&&getComputedStyle(text).whiteSpace==='pre-wrap'&&!document.querySelector('.continuous-document .continuous-paragraph'),'logical sequence preserved without reflow');
   const dates=['1978-09-23','1978-09-24','1978-09-28','1978-10-06','1978-10-07'];
   check(dates.every((date,i)=>text.textContent.indexOf(date)>=0&&(i===0||text.textContent.indexOf(date)>text.textContent.indexOf(dates[i-1]))),'dated sections stay in logical order');
   check((text.textContent.match(/handritad/g)||[]).length===4&&text.textContent.includes('[överstruket medd Tipp-X: Hej då Din kusin Ulf]'),'arrows and correction annotations retained');
   check(document.querySelector('.transcription-note').textContent===textPages[0].transcriptionNote,'authoritative reading-order annotation');
   const attachments=l.items.filter(i=>i.type==='attachment');check(attachments.length===3,'three attachments');
   check(originals.querySelectorAll('.continuous-original-page').length===5,'envelope and attachments separate from original stage');
   check(JSON.stringify([...originals.querySelectorAll('img')].slice(2).map(i=>i.getAttribute('src')))===JSON.stringify(attachments.map(i=>i.image)),'attachments registered order');
   for(const button of [...originals.querySelectorAll('button')].slice(2)) {
     document.querySelector('#original-tab').click();button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden,'attachment enlargement');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'attachment scroll and focus restoration');
   }
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer']),'only intended aftertext');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext after complete material');
   check(sections[0].querySelector('p').textContent===l.summary&&l.summary.startsWith('Ett långt')&&l.summary.length<250,'concise exact summary');
   sections.slice(1).forEach((s,i)=>check(s.querySelector('p').textContent===l.sections[i].content,'exact edited aftertext'));
   check(!document.querySelector('.letter-additional-section')&&!/##|Bild:|\\*\\*/.test(document.querySelector('.letter-view').textContent),'no raw archive structure');
   sections.forEach(s=>s.open=true);document.querySelector('#transcription-tab').click();
   check(document.documentElement.scrollWidth<=innerWidth,'logical transcription and expanded analysis no document overflow');
 }
 if(l.id==='1972-12-10') {
   check(pages.length===1&&frames.length===1,'single physical page');
   check(!document.querySelector('.letter-additional-section'),'no duplicate raw envelope aftertext');
   check(![...document.querySelectorAll('.letter-view h2, .letter-view summary')].some(h=>/^(Envelope|Front|Back|Description|Attachments)$/.test(h.textContent.trim())),'no source structure rendered as content');
   check(!document.querySelector('.letter-view').textContent.includes('Bild:')&&!document.querySelector('.letter-view').textContent.includes(String.fromCharCode(96)),'no raw image references or code markers');
   check(!l.sections.some(s=>s.title==='Attachments'),'no empty attachments section');
   for (const panel of [document.querySelector('#original-panel'),document.querySelector('#transcription-panel')]) {
     const envelope=panel.querySelector('.continuous-material');
     check(envelope.parentElement===panel&&envelope===panel.lastElementChild,'normal envelope material follows pages inside reader');
     check(envelope.querySelector('summary').textContent==='Kuvert och övrigt material','existing envelope disclosure');
     check(JSON.stringify([...envelope.querySelectorAll('h2')].map(h=>h.textContent))===JSON.stringify(['Kuvert framsida','Kuvert baksida']),'envelope sides rendered with normal headings');
   }
   check(JSON.stringify([...originals.querySelectorAll('img')].map(i=>i.getAttribute('src')))===JSON.stringify(l.items.filter(i=>i.type!=='page').map(i=>i.image)),'normal envelope originals and order');
   check(document.querySelectorAll('.letter-view > details').length===2,'summary and People follow safe card');
   check(!l.summary.includes('äldsta')&&l.writtenDate==='1972-12-08','new summary and writing date');
   const photo=document.querySelector('.preserved-object');
   check(document.querySelectorAll('.preserved-object').length===1&&photo.parentElement===document.querySelector('.letter-view'),'one separate safe card');
   check(document.querySelector('#transcription-panel').nextElementSibling===photo&&photo.nextElementSibling.querySelector('summary').textContent==='Sammanfattning','safe follows all material before analysis');
   document.querySelector('#transcription-tab').click();
   const positioned=[...document.querySelectorAll('.continuous-positioned')];
   check(positioned.length===4&&positioned.every(p=>getComputedStyle(p).whiteSpace==='pre-line'),'four positioned blocks preserve line breaks');
   check(positioned[0].textContent.trim()==='8/12-72'&&getComputedStyle(positioned[0]).textAlign==='right','positioned date');
   check(positioned.slice(1).every(p=>getComputedStyle(p).textAlign==='center'),'greetings and signature alignment');
   check(positioned[1].textContent.trim()==='HEJ!'&&positioned[2].textContent.trim()==='HEJDÅ'&&positioned[3].textContent.includes('Hälsningar')&&positioned[3].textContent.includes('                    Urban Sandlund'),'intentional headings and signature');
   const image=photo.querySelector('img');await image.decode();
   check(image.getAttribute('src')==='letters/1972/1972-12-10/artifact-junior-safe.jpg','existing safe image');
   check(photo.querySelector('h3').textContent==='Barnkassaskåp – Junior-Safe'&&photo.querySelector('.preserved-object-content p').textContent==='Kassaskåpet som Urban skriver om i brevet finns fortfarande bevarat.','existing safe caption');
   const button=photo.querySelector('button');button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src')===image.getAttribute('src'),'safe enlargement');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'safe focus and scroll restoration');
   check(document.documentElement.scrollWidth<=innerWidth,'positioned text and safe no overflow');
 }

 if(l.id==='1971-01-31') {
   check(pages.length===1&&frames.length===1,'single original page');
   check(pages[0].transcription==="Hej Ulf\\n\\nja jag vill turas om att skriva  \\nbrev. I söndas åkte pappa  \\nAndörjan (4,5 mil) han blev  \\n95 av 668 stycken men tråkit nog  \\nvar jag sjuk jag hade ont i magen  \\noch kräktes så jag hade inte så  \\nrolit jag har inte tagit något  \\nmärke vist är det spännande att se  \\npå ishockey men synd att sverige förlorade  \\nishocky mot finland\\n\\nskriv snart\\n\\nURBAN",'reviewed source transcription preserved exactly');
   check(!document.querySelector('.preserved-object'),'no contextual photo');
   check(!document.querySelector('.letter-additional-section'),'no raw source sections');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer']),'aftertext order and no Places');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext follows complete material');
   check(!/###|Bild:/.test(document.querySelector('.letter-view').textContent)&&!document.querySelector('.letter-view').textContent.includes(String.fromCharCode(96)),'no raw Markdown');
   sections.forEach(s=>s.open=true);
   const people=sections[2].textContent;
   check(people.includes('Urban Sandlund')&&people.includes('Ulf Sandlund')&&people.includes('Urbans kusin')&&people.includes('Pappa'),'People identities and relationship');
   check(!l.sections.some(s=>s.title==='Platser'),'no Places data');
   check(l.summary.length<200,'concise summary');
   check(document.documentElement.scrollWidth<=innerWidth,'expanded aftertext no overflow');
 }
 if(l.id==='1976-05-xx') {
   check(pages.length===2&&frames.length===2,'two mounted sheets, never twelve artificial pages');
   check(l.date==='1976-05-xx'&&l.writtenDate==='1976-05'&&l.postmarked==='Okänt'&&l.folder==='letters/1976/1976-05-xx/','curated identity and dates');
   document.querySelector('#transcription-tab').click();
   const preserved=[...document.querySelectorAll('.continuous-document .continuous-preserved')];
   check(preserved.length===2&&preserved.every((p,i)=>p.textContent===pages[i].transcription&&getComputedStyle(p).whiteSpace==='pre-wrap'),'exact whitespace and source line breaks');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'reviewed prose bypasses reflow');
   const diagram=document.querySelector('.continuous-spatial');
   const start=pages[0].transcription.indexOf('DUM NORRMAN        SMART');
   const end=pages[0].transcription.indexOf(pages[0].transcription.includes('\\r\\n')?'\\r\\n\\r\\nHej Ulf.':'\\n\\nHej Ulf.',start);
   check(diagram.textContent===pages[0].transcription.slice(start,end),'entire treasure joke verbatim');
   check(getComputedStyle(diagram).whiteSpace==='pre'&&getComputedStyle(diagram).fontFamily==='monospace'&&getComputedStyle(diagram).overflowX==='auto','fixed positions and local overflow');
   const at=offset=>{const r=document.createRange();r.setStart(diagram.firstChild,offset);r.setEnd(diagram.firstChild,offset+1);return r.getBoundingClientRect();};
   const smart=at(diagram.textContent.indexOf('SMART')),norse=at(diagram.textContent.indexOf('NORRMAN',12)),right=at(diagram.textContent.indexOf('                   O')+19),chest=at(diagram.textContent.indexOf('[SKATTKISTA]')),left=at(0);
   check(Math.abs(norse.left-right.left)<1&&smart.left>chest.left&&chest.left>left.left&&right.top>norse.top&&chest.top>right.top,'characters and chest retain relative columns and rows');
   const y=scrollY;diagram.scrollLeft=diagram.scrollWidth;check(diagram.scrollWidth<=diagram.clientWidth||diagram.scrollLeft>0,'passage content reachable by local scroll');check(scrollY===y,'local scroll preserves document position');diagram.scrollLeft=0;
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Platser']),'analysis intact and ordered');
   check(sections[0].querySelector('p').textContent===l.summary,'summary intact');
   const bullets=l.sections.find(s=>s.title==='Iakttagelser').content.split(/\\r?\\n\\r?\\n/).map(s=>sectionPlainText(s.replace(/^- /,'')));
   check(JSON.stringify([...sections[1].querySelectorAll('ul > li')].map(li=>li.textContent))===JSON.stringify(bullets)&&bullets.length===5,'five exact observation bullets');
   sections.slice(2).forEach(s=>check(s.querySelector('p').textContent===sectionPlainText(l.sections.find(a=>a.title===s.querySelector('summary').textContent).content),'exact analysis content'));
   check([...material.querySelectorAll('.transcription-text')].every((p,i)=>p.textContent===l.items.filter(i=>i.type!=='page')[i].transcription),'envelope text intact');
   sections.forEach(s=>s.open=true);check(document.documentElement.scrollWidth<=innerWidth,'expanded sheet letter no document overflow');
 }
 if(l.id==='1974-02-12'||l.id==='1974-02-19') {
   check(pages.length===2&&frames.length===2,'only two registered physical pages');
   check(JSON.stringify([...document.querySelectorAll('.original-stage .continuous-original-page .item-heading h2')].map(h=>h.textContent))===JSON.stringify(pages.map(p=>p.label)),'original labels preserved');
   document.querySelector('#transcription-tab').click();
   const preserved=[...document.querySelectorAll('.continuous-document .continuous-preserved')];
   check(preserved.length===2&&preserved.every((p,i)=>p.textContent===pages[i].transcription),'whole reviewed pages retained exactly');
   check(preserved.every(p=>getComputedStyle(p).whiteSpace==='pre-wrap'),'line breaks and whitespace preserved');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'SPECIAL bypasses prose splitting and reflow');
   if(l.id==='1974-02-12') {
     check(preserved.every(p=>p.childNodes.length===1&&p.firstChild.nodeType===Node.TEXT_NODE),'existing SPECIAL text nodes unchanged');
     check(preserved[1].textContent.includes('Kriv\\nnart\\nå\\nka\\nvar\\nnart\\nändas'),'vertical wordplay retained');
     check(preserved[1].textContent.includes('varv efter\\nvarv.')&&preserved[1].textContent.includes('Svar: 99 1/2.'),'spiral description and flap answer retained');
   } else {
     const recipe=document.querySelector('.continuous-recipe');
     check(recipe.textContent==='Recept:\\n1/2 dl socker          1 tsk salt\\n1 matsked bakpulver    1 kryddmått havregryn\\noch lite mjölk eller grädde.','exact two-column recipe including all spaces');
     check(getComputedStyle(recipe).whiteSpace==='pre'&&getComputedStyle(recipe).fontFamily==='monospace','recipe spacing uses fixed-width unwrapped text');
     const rectAt=term=>{const start=recipe.textContent.indexOf(term);const range=document.createRange();range.setStart(recipe.firstChild,start);range.setEnd(recipe.firstChild,start+1);return range.getBoundingClientRect();};
     const a=rectAt('1 tsk salt'),b=rectAt('1 kryddmått'),left=rectAt('1/2 dl');
     check(Math.abs(a.left-b.left)<1&&a.left>left.left&&b.top>a.top,'ingredient columns aligned and row order intact');
     const y=scrollY;recipe.scrollLeft=recipe.scrollWidth;check(recipe.scrollWidth<=recipe.clientWidth||recipe.scrollLeft>0,'narrow recipe can be scrolled');check(scrollY===y,'recipe scrolling does not jump document');recipe.scrollLeft=0;
   }
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer']),'existing aftertext order, no new sections');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext follows complete letter and envelope');
   check(sections[0].querySelector('p').textContent===l.summary,'exact summary');
   sections.slice(1).forEach((s,i)=>check(s.querySelector('p').textContent===sectionPlainText(l.sections[i].content),'existing analysis presentation'));
   check(!document.querySelector('.letter-additional-section')&&!/###|Bild:/.test(document.querySelector('.letter-view').textContent)&&!document.querySelector('.letter-view').textContent.includes(String.fromCharCode(96)),'no raw archive structure');
   for(const panel of [document.querySelector('#original-panel'),document.querySelector('#transcription-panel')]) {
     const envelope=panel.querySelector('.continuous-material');
     check(envelope===panel.lastElementChild&&envelope.querySelector('summary').textContent==='Kuvert och övrigt material','normal separate envelope UI');
     check(JSON.stringify([...envelope.querySelectorAll('h2')].map(h=>h.textContent))===JSON.stringify(l.items.filter(i=>i.type!=='page').map(i=>i.label)),'registered envelope labels');
   }
   const probe=document.createElement('p');probe.className='transcription-text continuous-preserved';probe.textContent='  A  B\\n    C\\n\\nD';preserved[0].parentElement.append(probe);
   check(getComputedStyle(probe).whiteSpace==='pre-wrap'&&probe.textContent==='  A  B\\n    C\\n\\nD','meaningful whitespace preserved by reader styling');probe.remove();
   if(l.id==='1974-02-12') {
   const vertical=preserved[1].textContent.indexOf('Kriv');
   const lineTops=[0,5,10,12,15,19,24].map(offset=>{const range=document.createRange();range.setStart(preserved[1].firstChild,vertical+offset);range.setEnd(preserved[1].firstChild,vertical+offset+1);return range.getBoundingClientRect().top;});
   check(lineTops.every((top,i)=>i===0||top>lineTops[i-1]),'vertical wordplay displays on distinct ordered lines');
   }
   sections.forEach(s=>s.open=true);
   check(document.documentElement.scrollWidth<=innerWidth,'SPECIAL and expanded aftertext no overflow');
   check(JSON.stringify(l)===before,'all SPECIAL content unchanged');
 }
 if(l.id==='1974-09-17') {
   const photo=document.querySelector('.preserved-object');
   const summaries=[...document.querySelectorAll('.letter-view > details')];
   check(!photo.closest('#transcription-panel')&&!photo.closest('#original-panel'),'context photo outside complete letter material');
   check(document.querySelectorAll('.preserved-object').length===1&&photo.parentElement===document.querySelector('.letter-view'),'one separate contextual card');
   check(document.querySelector('#transcription-panel').nextElementSibling===photo,'context photo follows complete reader');
   check(photo.nextElementSibling===summaries[0]&&summaries[0].querySelector('summary').textContent==='Sammanfattning','context photo before summary and analysis');
   check(!document.querySelector('.inline-context-photo'),'no experimental inline placement');
   check(photo.querySelector('h3').textContent==='Urban och Frasse','context title unchanged');
   check(JSON.stringify(summaries.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Djur']),'analysis sections order');
   document.querySelector('#transcription-tab').click();
   const contextImage=photo.querySelector('img');await contextImage.decode();check(contextImage.getAttribute('src')==='letters/1974/1974-09-17/urban-frasse.jpg','context image unchanged');
   check(photo.querySelector('.preserved-object-content p').textContent==='Urban och Frasse, fotograferade under samma period som brevet skrevs.','caption unchanged');
   check(!photo.closest('.original-stage'),'archival card distinct from originals');
   check(contextImage.getBoundingClientRect().width<=112,'context thumbnail size unchanged');
   document.querySelector('#transcription-tab').click();
   const button=photo.querySelector('button');button.scrollIntoView({behavior:'instant',block:'center'});button.focus({preventScroll:true});const y=scrollY;button.click();await viewerContent.querySelector('img').decode();check(!viewer.hidden&&viewerContent.querySelector('img').getAttribute('src')===contextImage.getAttribute('src'),'context enlargement');closeViewer();check(document.activeElement===button&&Math.abs(scrollY-y)<2,'context close restores focus and scroll');
   summaries.forEach(s=>s.open=true);check(document.documentElement.scrollWidth<=innerWidth,'expanded analysis no overflow');
   descriptions.forEach(p=>p.closest('details').open=true);check(document.documentElement.scrollWidth<=innerWidth,'expanded descriptions no overflow');
   check(JSON.stringify(l)===before,'all contextual data unchanged');
 }
 if(l.id==='1975-08-27') {
   check(pages.length===4&&frames.length===4,'four physical pages');
   check(l.writtenDate==='1975-08-16'&&l.postmarked==='1975-08-27'&&l.senderAge===12&&l.from==='Urban Sandlund'&&l.to==='Ulf Sandlund'&&l.fromPlace==='Piteå'&&l.toPlace==='Mölndal','source metadata');
   const texts=[...document.querySelectorAll('.continuous-document .transcription-text')];
   check(texts.every((p,i)=>p.textContent===visibleText(pages[i].transcription)&&getComputedStyle(p).whiteSpace==='pre-wrap'),'reviewed line breaks retained');
   check(!document.querySelector('.continuous-document .continuous-paragraph'),'no prose reflow');
   check(document.querySelector('.frasse-exclamation')?.textContent==='Fruktansvärt.','oversized emphasis');
   check(texts[0].textContent.includes('(Pil: Där har Frasse trampat.)')&&texts[0].textContent.includes('Marginaltext:')&&texts[1].textContent.includes('(Texten slingrar sig runt eftersom Frasse ligger på pappret.)')&&texts[3].textContent.includes('(Teckning av biologiläraren.)')&&texts[3].textContent.includes('Konica, Konika, du är bra.\\nMen som Agfa ska de va.\\nAgfa, Agfa, Agfa.'),'annotations and rhyme');
   check(material.textContent.includes('Ett stort S med orden:')&&material.textContent.includes('- kriv')&&material.textContent.includes('- så'),'source envelope wordplay');
   const sections=[...document.querySelectorAll('.letter-view > details')];
   check(JSON.stringify(sections.map(s=>s.querySelector('summary').textContent))===JSON.stringify(['Sammanfattning','Iakttagelser','Personer','Djur']),'aftertext order');
   check(document.querySelector('#transcription-panel').nextElementSibling===sections[0],'aftertext follows complete letter');
   sections.forEach(s=>s.open=true);
   check(!/\\*\\*|###|page-0|envelope-/.test(document.querySelector('.letter-view').textContent),'no raw Markdown');
   check(document.documentElement.scrollWidth<=innerWidth,'expanded aftertext no overflow');
 }
 document.querySelector('#transcription-tab').click();headings[Math.min(1,headings.length-1)].scrollIntoView({behavior:'instant',block:'start'});
 return 'text, order, images, envelopes, scroll, layout passed';
 })()`));
 const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(profile,`reader-${id}-${width}.png`),Buffer.from(shot.data,'base64'));
 if(id==='1974-02-19'||id==='1976-05-xx') {
 await evaluate(`document.querySelector('.continuous-recipe').scrollIntoView({behavior:'instant',block:'center'})`);
 const recipe=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(profile,`${id}-spatial-${width}.png`),Buffer.from(recipe.data,'base64'));
 }
 if(id==='1974-09-17') {
 await evaluate(`document.querySelector('.preserved-object').scrollIntoView({behavior:'instant',block:'center'})`);
 const context=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(profile,`context-${width}.png`),Buffer.from(context.data,'base64'));
 }
 }
 }
 assert.equal(await evaluate(`(async()=>{renderLetter(letters.find(l=>l.id==='1976-12-30'));document.querySelector('.letter-view a[href="#brev/1976-unknown-canned-heat-puzzle"]').click();await new Promise(r=>setTimeout(r,100));return activeLetter.id==='1976-unknown-canned-heat-puzzle'&&!!document.querySelector('.letter-view')})()`),true);
 assert.equal(await evaluate(`renderLetter(letters.find(l=>l.id==='1980-12-29'));document.querySelector('.next-image').click();activeImageIndex===1&&!document.querySelector('.continuous-reading')`),true);
 await cdp('Page.navigate', {url: `http://127.0.0.1:${server.address().port}/#brev/1977-04-04`}, sessionId);
 for (let n = 0; n < 50 && !await evaluate(`activeLetter?.id === '1977-06-30'`); n++) {
   await new Promise(resolve => setTimeout(resolve, 100));
 }
 assert.equal(await evaluate('location.hash'), '#brev/1977-06-30');
 for (const width of [1280, 390, 320]) {
   await cdp('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: 1, mobile: width < 600}, sessionId);
   const layout = await evaluate(`(async () => {
     const check = (condition, message) => { if (!condition) throw Error(message); };
     const hasLayout = element => element.getClientRects().length > 0;
     const tabs = [...document.querySelectorAll('[role="tablist"] [role="tab"]')];
     check(tabs.length === 2 && tabs.map(tab => tab.textContent).join(',') === 'Original,Text' && tabs.every(hasLayout), 'exactly two visible reader tabs');
     const [originalTab, textTab] = tabs;
     const textPanel = document.querySelector('#transcription-panel');
     const originalPanel = document.querySelector('#original-panel');
     const photo = document.querySelector('.supplementary-archive-photo');
     const pages = activeLetter.items.filter(item => item.type === 'page');
     const texts = [...textPanel.querySelectorAll('.continuous-document .transcription-text')];
     const originals = [...originalPanel.querySelectorAll('.original-stage img')];
     const checkMode = showOriginal => {
       check(hasLayout(originalPanel) === showOriginal && hasLayout(textPanel) === !showOriginal, 'only the selected panel is visible');
       check(originalTab.getAttribute('aria-selected') === String(showOriginal) && textTab.getAttribute('aria-selected') === String(!showOriginal), 'selected tab state');
       check(originals.every(img => hasLayout(img) === showOriginal) && texts.every(text => hasLayout(text) === !showOriginal), 'pages follow the active tab');
       check(hasLayout(photo), 'supplementary photo visible in both modes');
       check(document.documentElement.scrollWidth <= innerWidth, 'no horizontal overflow');
     };
     check(!document.querySelector('.image-navigation'), 'no page navigation');
     check(textPanel.nextElementSibling === photo && !photo.closest('[role="tabpanel"]') && photo.parentElement === originalPanel.parentElement, 'photo after and outside both reader panels');
     check(texts.length === 15 && originals.length === 15, '15 physical pages');
     check(document.querySelectorAll('.letter-view .transcription-text').length === 15 && !originalPanel.querySelector('.item-transcription'), 'each transcription appears once and only under Text');
     check(!textPanel.querySelector('img'), 'no page scans under Text');
     check(texts.every((text, i) => text.closest('.continuous-text-page').querySelector('h2').textContent === pages[i].label), 'page markers in physical order');
     check(texts.every((text, i) => text.textContent === pages[i].transcription && getComputedStyle(text).whiteSpace === 'pre-wrap'), 'exact text in physical order');
     check(originals.every((image, i) => image.getAttribute('src') === pages[i].image), 'original image order');
     check(originals.every(image => document.querySelectorAll('img[src="' + image.getAttribute('src') + '"]').length === 1), 'each original appears once');
     checkMode(true);
     const image = photo.querySelector('img');
     const button = photo.querySelector('button');
     check(document.querySelectorAll('img[src="' + activeLetter.archivePhoto.image + '"]').length === 1, 'one supplementary image');
     check(photo.querySelector('h2').textContent === activeLetter.archivePhoto.label, 'photo heading');
     check(photo.querySelector('figcaption').textContent === activeLetter.archivePhoto.caption, 'photo caption');
     for (const original of [...originals, image, originalPanel.querySelector('.continuous-material img')]) {
       await original.decode();
       check(original.naturalWidth > 0, 'image decodes');
     }
     check(image.getBoundingClientRect().width > originalPanel.clientWidth * 0.8, 'large responsive class photo');
     const originalButton = originals[0].closest('button');
     originalButton.scrollIntoView({behavior: 'instant', block: 'center'});
     originalButton.focus({preventScroll: true});
     const originalScroll = scrollY;
     originalButton.click();
     await viewerContent.querySelector('img').decode();
     check(!viewer.hidden && viewerContent.querySelector('img').src === originals[0].src, 'original image can be enlarged');
     closeViewer();
     check(document.activeElement === originalButton && Math.abs(scrollY - originalScroll) < 2, 'original viewer restores focus and scroll');
     textTab.click();
     checkMode(false);
     button.scrollIntoView({behavior: 'instant', block: 'center'});
     button.focus({preventScroll: true});
     button.click();
     await viewerContent.querySelector('img').decode();
     check(!viewer.hidden && viewerContent.querySelector('img').src === image.src, 'class photo can be enlarged');
     closeViewer();
     check(document.activeElement === button, 'viewer restores focus');
     document.querySelectorAll('.letter-view details').forEach(details => details.open = true);
     check(document.documentElement.scrollWidth <= innerWidth, 'no horizontal overflow');
     originalTab.click();
     checkMode(true);
     return innerWidth;
   })()`);
   assert.equal(layout, width);
   console.log(width, '1977-06-30: visible tabs, exact text, original sequence, archive photo and zoom passed');
 }
 await cdp('Page.navigate', {url: `http://127.0.0.1:${server.address().port}/#brev/1977-11-03`}, sessionId);
 for (let n = 0; n < 50 && !await evaluate(`activeLetter?.id === '1977-11-03'`); n++) {
   await new Promise(resolve => setTimeout(resolve, 100));
 }
 for (const width of [1280, 390]) {
   await cdp('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: 1, mobile: width < 600}, sessionId);
   await evaluate(`(async () => {
     const check = (condition, message) => { if (!condition) throw Error(message); };
     const original = document.querySelector('#original-panel');
     const text = document.querySelector('#transcription-panel');
     const photos = [...document.querySelectorAll('.supplementary-archive-photo')];
     const headings = panel => [...panel.querySelectorAll('.continuous-original-page > header > h2, .continuous-text-page > h2')].map(heading => heading.textContent);
     const pageLabels = Array.from({length: 8}, (_, i) => 'Sida ' + (i + 1));
     const materialLabels = ['Kuvert framsida', 'Kuvert baksida', 'Bilaga 1', 'Bilaga 2', 'Bilaga 3', 'Bilaga 4'];
     check(activeLetter.id === '1977-11-03' && activeLetter.senderAge === 14, 'letter and age');
     check(original.closest('.continuous-reading') && !document.querySelector('.image-navigation'), 'continuous reader');
     for (const panel of [original, text]) {
       check(headings(panel).join() === [...pageLabels, ...materialLabels].join(), 'pages and supplementary original material in order');
       panel.querySelector('.continuous-material').open = true;
     }
     const scans = [...original.querySelectorAll('img')];
     const orderedItems = [...activeLetter.items.filter(item => item.type === 'page'), ...activeLetter.items.filter(item => item.type !== 'page')];
     check(scans.length === 14 && scans.every((scan, i) => scan.getAttribute('src') === orderedItems[i].image), 'eight page scans and six original material scans');
     const texts = [...text.querySelectorAll('.continuous-document .transcription-text')];
     check(texts.length === 8 && texts.every((node, i) => node.textContent === activeLetter.items[i + 2].transcription && getComputedStyle(node).whiteSpace === 'pre-wrap'), 'exact page text and line breaks');
     check(photos.map(photo => photo.querySelector('h2').textContent).join() === 'Mamms cyklar på rullar,Katamaranen Jeanette', 'photo order');
     check(text.nextElementSibling === photos[0] && photos[0].nextElementSibling === photos[1] &&
       photos[1].nextElementSibling.querySelector('summary').textContent.trim() === 'Sammanfattning', 'photos between complete reader and analysis');
     for (const [tab, panel] of [['original-tab', original], ['transcription-tab', text]]) {
       document.getElementById(tab).click();
       check(!panel.hidden && (panel === text ? original : text).hidden, 'active tab');
       for (const photo of photos) {
         const img = photo.querySelector('img');
         check(photo.getClientRects().length && [...document.images].filter(image => image.src === img.src).length === 1, 'photo visible once');
         await img.decode();
         const button = photo.querySelector('button');
         button.focus({preventScroll: true});
         button.click();
         await viewerContent.querySelector('img').decode();
         check(!viewer.hidden && viewerContent.querySelector('img').src === img.src, 'photo magnifies');
         closeViewer();
         check(document.activeElement === button, 'viewer restores focus');
       }
       check(document.documentElement.scrollWidth <= innerWidth, 'no horizontal overflow');
     }
     await Promise.all(scans.map(scan => scan.decode()));
   })()`);
   console.log(width, '1977-11-03: both tabs, page and attachment order, two unique archive photos and zoom passed');
 }
 for (const date of ['1978-01-09', '1978-04-17', '1978-06-12', '1978-08-24']) {
 await cdp('Page.navigate', {url: `http://127.0.0.1:${server.address().port}/#brev/${date}`}, sessionId);
 for (let n = 0; n < 50 && !await evaluate(`activeLetter?.id === '${date}'`); n++) {
   await new Promise(resolve => setTimeout(resolve, 100));
 }
 for (const width of [1280, 390]) {
   await cdp('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: 1, mobile: width < 600}, sessionId);
   await evaluate(`(async () => {
     const check = (condition, message) => { if (!condition) throw Error(message); };
     const original = document.querySelector('#original-panel');
     const text = document.querySelector('#transcription-panel');
     const [front, back] = activeLetter.items;
     const pages = activeLetter.items.filter(item => item.type === 'page');
     const attachments = activeLetter.items.filter(item => item.type === 'attachment');
     const august = activeLetter.id === '1978-08-24';
     const page = pages[0];
     const june = activeLetter.id === '1978-06-12';
     check(pages.length === (august ? 5 : june ? 2 : 1), 'page count');
     if (june) check(activeLetter.writtenDate === '1978-06-06', 'June writing date');
     check(activeLetter.id === '${date}' && activeLetter.senderAge === 15 &&
       activeLetter.postmarked === '${date}', 'letter metadata');
     if (activeLetter.id === '1978-01-09') check(activeLetter.writtenDate === '1977-12-28', 'writing date');
     document.getElementById('original-tab').click();
     check(!original.hidden && text.hidden, 'Original tab');
     original.querySelector('.continuous-material').open = true;
     const scans = [...original.querySelectorAll('img')];
     check(scans.map(scan => scan.getAttribute('src')).join() === [...pages, front, back, ...attachments].map(item => item.image).join(), 'scan order');
     await Promise.all(scans.map(scan => scan.decode()));
     pages.forEach((item, i) => {
       check(scans[i].naturalWidth === 1800 && scans[i].naturalHeight === 2400, 'optimized portrait scan');
       if (june) check(item.page === i + 1 && item.image.endsWith('/derived/page-0' + (i + 1) + '.webp'), 'June scan order');
     });
     document.getElementById('transcription-tab').click();
     check(original.hidden && !text.hidden, 'Text tab');
     const bodies = text.querySelectorAll('.continuous-document .transcription-text');
     const body = bodies[0];
     check(bodies.length === pages.length && pages.every((item, i) =>
       bodies[i].textContent === item.transcription && getComputedStyle(bodies[i]).whiteSpace === 'pre-wrap'), 'exact page text and line breaks');
     if (june) check(pages.every((item, i) => item.transcription.split('\\n').length === [29, 6][i]), 'June line breaks');
     if (activeLetter.id === '1978-04-17') {
       check(body.innerText === page.transcription && body.textContent.length === 1881 &&
         body.textContent.split('\\n').length === 44, 'reviewed margins and line breaks');
     }
     if (august) {
       check(activeLetter.writtenDate === '1978-08-16' && activeLetter.writingType === 'handwritten', 'August metadata');
       check(attachments.length === 2 && scans.length === 9, 'complete labyrinth game');
       check(pages.every((p,i) => p.transcription.split('\\n').length === [19,22,11,17,16][i]), 'August line breaks');
       const descriptions = text.querySelectorAll('.continuous-material .item-description');
       [front, back, ...attachments].forEach((item,i) => {
         const paragraphs = descriptions[i].querySelectorAll('p');
         check(paragraphs[0].textContent === item.description, 'exact description');
         if (i >= 2) check(item.observation && paragraphs[1].textContent === item.observation, 'individual observation');
       });
       const sections = [...document.querySelectorAll('.letter-view .letter-collapsible-section')];
       check(sections.map(s => s.querySelector('.letter-collapsible-heading').textContent).join() === 'Sammanfattning,Personer,Djur,Iakttagelser,Platser', 'analysis order');
       sections.forEach((s,i) => {
         s.open = true;
         const content = activeLetter.sections.slice(-5)[i].content;
         check(s.querySelector('p').textContent === content.replaceAll('**','') && s.querySelectorAll('strong').length === (content.split('**').length - 1) / 2, 'analysis text and emphasis');
       });
     }
     if (august || june || activeLetter.id === '1978-04-17') {
       const material = text.querySelector('.continuous-material');
       material.open = true;
       const sides = material.querySelectorAll('.transcription-text');
       check(sides.length === 2 && sides[0].textContent === front.transcription &&
         sides[1].textContent === back.transcription, 'exact envelope texts');
     }
     check(document.documentElement.scrollWidth <= innerWidth, 'no horizontal overflow');
   })()`);
   console.log(width, date, 'metadata, both tabs, exact text and scan order passed');
 }
 }
 assert.equal(await evaluate(`[...continuousReadingLetterIds].sort().join(',')==='1971-01-31,1972-12-10,1974-02-12,1974-02-19,1974-03-05,1974-08-23,1974-09-17,1975-05-29,1975-07-22,1975-08-27,1976-04-20,1976-05-xx,1976-08-07,1976-08-27,1976-09-xx,1976-11-14,1976-12-27,1976-12-30,1977-01-18,1977-03-02,1977-03-29,1977-04-03,1978-07-25,1978-09-29,1979-01-27,1980-10-19'`),true);
});
