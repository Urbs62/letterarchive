// Real browser smoke test, using Chrome's DevTools pipe; no npm dependencies.
import { withBrowserTestResources } from "./browser-test-resources.mjs";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

const root = process.cwd();
const server = createServer(async (request, response) => {
  const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const file = path.resolve(root, `.${name === "/" ? "/index.html" : name}`);
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  try {
    const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css", ".jpg": "image/jpeg" };
    response.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await withBrowserTestResources(server, "archive-browser-test", async ({ browser, profile }) => {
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
  const { targetId } = await cdp("Target.createTarget", { url: `http://127.0.0.1:${server.address().port}/` });
  const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  const evaluate = async expression => {
    const result = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  console.log('Browser connected');
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    ready = await evaluate(`!!document.querySelector('.letter-card')`);
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (!ready) throw new Error(await evaluate(`document.documentElement.outerHTML`));
  console.log('Archive loaded');
  await cdp('Page.bringToFront', {}, sessionId);
  for (const width of [1280, 390]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 }, sessionId);
    await cdp('Page.reload', {}, sessionId);
    await new Promise(resolve => setTimeout(resolve, 200));
    for (let attempt = 0; attempt < 50 && !await evaluate(`!!document.querySelector('.year-toggle')`); attempt++) await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(await evaluate(`[...document.querySelectorAll('.year-group')].every(group => {
      const grid = group.querySelector('.letter-grid');
      return grid.hidden && getComputedStyle(grid).display === 'none' && group.querySelector('button').getAttribute('aria-expanded') === 'false';
    })`), true);
    const collapsedScreenshot = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId);
    await writeFile(path.join(profile, `collapsed-${width}.png`), Buffer.from(collapsedScreenshot.data, 'base64'));
    await evaluate(`document.querySelectorAll('.year-toggle').forEach(toggle => toggle.click())`);
    const overview = await evaluate(`(() => {
      const groups = [...document.querySelectorAll('.year-group')];
      if (groups.length < 3) throw new Error('Expected several years');
      const links = [...document.querySelectorAll('.open-letter')].map(a => a.getAttribute('href'));
      for (const group of groups.slice(0, 3)) {
        const toggle = group.querySelector('button');
        const grid = group.querySelector('.letter-grid');
        if (grid.hidden || toggle.getAttribute('aria-controls') !== grid.id) throw new Error('Initial state or control association');
        toggle.click();
        if (!grid.hidden || getComputedStyle(grid).display !== 'none' || toggle.getAttribute('aria-expanded') !== 'false') throw new Error('Collapse');
        toggle.click();
        if (grid.hidden || toggle.getAttribute('aria-expanded') !== 'true') throw new Error('Expand');
      }
      if (JSON.stringify(links) !== JSON.stringify([...document.querySelectorAll('.open-letter')].map(a => a.getAttribute('href')))) throw new Error('Links changed');
      const borders = ['urban-to-ulf', 'ulf-to-urban'].map(direction => {
        const cards = [...document.querySelectorAll('.letter-card.' + direction)];
        if (!cards.length) throw new Error('Missing direction ' + direction);
        for (const card of cards) {
          const style = getComputedStyle(card);
          if (['Top', 'Right', 'Bottom', 'Left'].some(side => style['border' + side + 'Width'] !== '3px')) throw new Error('Border width');
        }
        return getComputedStyle(cards[0]).borderColor;
      });
      if (borders[0] === borders[1]) throw new Error('Direction colors identical');
      if (document.documentElement.scrollWidth > innerWidth) throw new Error('Horizontal overflow');
      groups[0].querySelector('button').focus();
      return { years: groups.length, items: links.length, borders };
    })()`);
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 }, sessionId);
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, sessionId);
    assert.equal(await evaluate(`document.querySelector('.letter-grid').hidden`), true);
    await evaluate(`document.querySelectorAll('.year-group')[1].querySelector('.open-letter').click()`);
    for (let attempt = 0; attempt < 50 && !await evaluate(`!!document.querySelector('.back-link')`); attempt++) await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(await evaluate(`!!document.querySelector('.original-frame')`), true);
    await evaluate(`document.querySelector('.back-link').click()`);
    for (let attempt = 0; attempt < 50 && !await evaluate(`!!document.querySelector('.year-toggle')`); attempt++) await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(await evaluate(`document.querySelector('.letter-grid').hidden`), true);
    await evaluate(`document.querySelector('.year-toggle').click()`);
    await evaluate(`document.querySelector('.year-group').scrollIntoView({ behavior: 'instant' })`);
    const screenshot = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId);
    await writeFile(path.join(profile, `overview-${width}.png`), Buffer.from(screenshot.data, 'base64'));
    console.log('Overview passed:', width, overview);
  }
  for (const width of [1280, 390]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 }, sessionId);
    for (const id of ['1972-12-10', '1974-09-17']) {
    await evaluate(`(async () => {
      const letter = letters.find(letter => letter.id === '${id}');
      const unchanged = JSON.stringify(letter);
      renderLetter(letter);
      const reference = document.querySelector('.preserved-object');
      const isSafe = letter.id === '1972-12-10';
      if (reference.querySelector('h2').textContent !== (isSafe ? 'Bevarat föremål' : 'Personer i brevet')) throw new Error('Reference heading');
      if (reference.querySelector('h3').textContent !== (isSafe ? 'Barnkassaskåp – Junior-Safe' : 'Urban och Frasse')) throw new Error('Reference title');
      if (reference.parentElement !== document.querySelector('.letter-view') ||
        reference.nextElementSibling.querySelector('summary').textContent !== 'Sammanfattning' ||
        (!isSafe && document.querySelector('#transcription-panel').nextElementSibling !== reference)) throw new Error('Reference placement');
      document.querySelector('#transcription-tab').click();
      const thumbnail = reference.querySelector('img');
      if (!thumbnail.getAttribute('src').endsWith(isSafe ? '/artifact-junior-safe.jpg' : '/urban-frasse.jpg')) throw new Error('Reference image');
      await thumbnail.decode();
      if (!thumbnail.naturalWidth || thumbnail.getBoundingClientRect().width > 112) throw new Error('Thumbnail size or image');
      document.querySelector('#transcription-tab').click();
      if (document.querySelector('.continuous-reading')) {
        const pages = letter.items.filter(item => item.type === 'page');
        const texts = [...document.querySelectorAll('.continuous-document .continuous-text-page')]
          .map(page => [...page.querySelectorAll('.transcription-text')].map(text => text.textContent).join(''));
        if (JSON.stringify(texts) !== JSON.stringify(pages.map(page => page.transcription))) throw new Error('Continuous transcription changed');
      } else {
        while (activeLetter.items[activeImageIndex].type !== 'page') moveImage(1);
        if (document.querySelector('.transcription-text').textContent !== letter.items[activeImageIndex].transcription) throw new Error('Transcription changed');
      }
      const button = reference.querySelector('button');
      button.focus(); button.click();
      await viewerContent.querySelector('img').decode();
      if (viewer.hidden || viewerContent.querySelector('img').getAttribute('src') !== thumbnail.getAttribute('src')) throw new Error('Enlargement');
      closeViewer();
      if (!viewer.hidden || document.activeElement !== button) throw new Error('Viewer close or focus');
      if (JSON.stringify(letter) !== unchanged) throw new Error('Letter data changed');
      if (document.documentElement.scrollWidth > innerWidth) throw new Error('Reference overflow');
    })()`);
    await evaluate(`new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
    await evaluate(`document.querySelector('.preserved-object').scrollIntoView({ behavior: 'instant', block: 'center' })`);
    const screenshot = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId);
    await writeFile(path.join(profile, `context-${id}-${width}.png`), Buffer.from(screenshot.data, 'base64'));
    }
    await evaluate(`for (const letter of letters.filter(letter => !['1972-12-10', '1974-09-17', '1974-08-23', '1976-08-27'].includes(letter.id))) {
      renderLetter(letter);
      if (document.querySelector('.preserved-object')) throw new Error('Reference on another letter');
    }
    renderArchive();`);
    console.log('Both contextual images passed:', width);
  }
  const results = await evaluate(`(async () => {
    const checks = [];
    function check(value, label) { if (!value) throw new Error(label); checks.push(label); }
    const imageReady = async () => {
      const image = document.querySelector('.original-frame img');
      check(!!image, 'original image exists');
      await image.decode();
      check(image.naturalWidth > 0, 'image decoded');
    };
    const originalOrder = letters.filter(l => l.type !== 'artifact').slice().sort((a,b) => a.date.localeCompare(b.date)).map(l => l.id);
    check(JSON.stringify(letters.filter(l => l.type !== 'artifact').slice().sort((a,b) => sortValue(a).localeCompare(sortValue(b))).map(l => l.id)) === JSON.stringify(originalOrder), 'legacy chronological order');
    const card = [...document.querySelectorAll('.letter-card')].find(c => c.querySelector('a')?.getAttribute('href') === '#brev/1977-unknown-intelligenstest');
    check(card && card.textContent.includes('Efter 1977-04-08'), 'artifact card and date');
    check(card.closest('.year-group').querySelector('h2').textContent === '1977', 'artifact grouped in 1977');
    check(!card.querySelector('time').hasAttribute('datetime'), 'no invented exact datetime');
    for (const [id, kind] of [['1980-12-29', 'letter'], ['1977-04-09', 'postcard'], ['1977-unknown-intelligenstest', 'artifact'], ['1978-08-16-korsordsfacit', 'artifact'], ['1974-after-eurovision-abba', 'artifact']]) {
      history.replaceState(null, '', '#brev/' + id);
      handleRoute();
      check(activeLetter.type === kind, id + ' type and route');
      const current = activeLetter;
      check(document.querySelector('h1').textContent === displayDate(current), id + ' date');
      if (kind !== 'artifact') check(document.querySelector('.letter-heading').textContent.includes(current.to), id + ' recipient');
      for (let index = 0; index < current.items.length; index++) {
        await imageReady();
        check(document.querySelector('.original-frame img').getAttribute('src') === current.items[index].image, id + ' image order ' + index);
        document.querySelector('#transcription-tab').click();
        check(!document.querySelector('#transcription-panel').hidden, 'text tab');
        check((document.querySelector('.transcription-text')?.textContent || '') === (current.items[index].transcription || ''), id + ' exact transcription ' + index);
        document.querySelector('#original-tab').click();
        document.querySelector('.original-frame').click();
        check(!viewer.hidden && viewerContent.querySelector('img').getAttribute('src') === current.items[index].image, 'enlarged image');
        document.querySelector('.viewer-close').click();
        check(viewer.hidden, 'close viewer');
        if (index < current.items.length - 1) document.querySelector('.next-image').click();
      }
      check(document.querySelector('.next-image').disabled, 'last image boundary');
      if (current.items.length > 1) { document.querySelector('.previous-image').click(); check(activeImageIndex === current.items.length - 2, 'previous image'); }
      if (kind === 'artifact') {
        check(document.querySelector('.eyebrow').textContent === 'Arkivfynd', 'artifact type label');
        for (const title of ['Arkivuppgifter', 'Sammanfattning', 'Iakttagelser', 'Personer', 'Platser']) {
          const section = [...document.querySelectorAll('details')].find(s => s.querySelector('summary').textContent.includes(title));
          check(!!section, title + ' section');
          section.querySelector('summary').click();
          check(section.open, title + ' expands');
        }
        check(!document.querySelector('.letter-view').textContent.includes('Urbans ålder'), 'artifact age omitted');
        const expectedDate = { '1977-unknown-intelligenstest': 'Efter 1977-04-08', '1978-08-16-korsordsfacit': '1978-08-16', '1974-after-eurovision-abba': 'Efter Eurovision 1974' }[id];
        check(document.querySelector('h1').textContent === expectedDate, 'artifact date preserved');
        for (const field of current.metadata) check(document.querySelector('.letter-view').textContent.includes(field.label + ': ' + field.value), 'artifact field ' + field.label);
      }
      history.replaceState(null, '', location.pathname); handleRoute();
      check(!!document.querySelector('.letter-card'), 'return to archive');
    }
    const abbaCard = document.querySelector('a[href="#brev/1974-after-eurovision-abba"]').closest('.letter-card');
    check(abbaCard.closest('.year-group').querySelector('h2').textContent === '1974', 'ABBA grouped in 1974');
    check(abbaCard.textContent.includes('Efter Eurovision 1974'), 'ABBA descriptive card date');
    check(!abbaCard.querySelector('time').hasAttribute('datetime'), 'ABBA no invented exact date');
    check(abbaCard.closest('.year-group').querySelector('.letter-card') === abbaCard, 'ABBA year-only sorting placement');
    const abba = letters.find(l => l.id === '1974-after-eurovision-abba');
    check(sortValue(abba) === '1974', 'ABBA year-only sort key');
    check(abba.items[0].image === 'archive-finds/1974-after-eurovision-abba/abba-melodifestivalen.jpg', 'ABBA discovered image');
    for (const date of ['1977', '1977-04', 'Okänt']) {
      const item = { id: 'temporary', type: 'artifact', title: 'Karta', date, dateLabel: date, items: [] };
      renderLetter(item);
      check(document.querySelector('h1').textContent === date, date + ' unchanged date label');
      check(document.querySelector('.original-stage').textContent === 'Inga bilder registrerade.', 'zero images');
    }
    check(archiveYear({ date: 'Okänt' }) === 'Okänt år', 'unknown year group');
    check(formatDate('1976-05-xx') === 'maj 1976', 'legacy month date');
    check(formatDate('1978-unknown-01') === 'Troligen 1978', 'legacy unknown date');
    return checks;
  })()`);
  assert.ok(results.length > 30);
  console.log(`Browser passed: ${results.length} checks (letter, postcard, artifact; images, text, dates, metadata, sections, navigation).`);
  async function checkSinglePageReader(width, id, writtenDate) {
    await evaluate(`location.hash = '#brev/${id}'`);
    for (let attempt = 0; attempt < 50 && !await evaluate(`activeLetter?.id === '${id}'`); attempt++) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    await evaluate(`(async () => {
      const check = (condition, message) => { if (!condition) throw new Error(message); };
      const visible = element => element.getClientRects().length > 0;
      const [originalTab, textTab] = document.querySelectorAll('.mode-tabs [role=tab]');
      const original = document.getElementById(originalTab.getAttribute('aria-controls'));
      const text = document.getElementById(textTab.getAttribute('aria-controls'));
      const letter = activeLetter;
      check(letter.id === '${id}' && document.querySelector('h1 time').dateTime === letter.id, 'archive date');
      check(letter.writtenDate === '${writtenDate}', 'written date');
      check(document.querySelectorAll('.mode-tabs [role=tab]').length === 2, 'exactly two tabs');
      check(originalTab.textContent === 'Original' && textTab.textContent === 'Text', 'tab labels');
      const select = (tab, panel, otherTab, otherPanel) => {
        const { x, y, width, height } = tab.getBoundingClientRect();
        check(width && height && tab.contains(document.elementFromPoint(x + width / 2, y + height / 2)), 'tab is visible and clickable');
        tab.click();
        check(tab.getAttribute('aria-selected') === 'true' && otherTab.getAttribute('aria-selected') === 'false', 'tab selection');
        check(visible(panel) && !visible(otherPanel), 'exclusive panel visibility');
      };
      select(textTab, text, originalTab, original);
      const letterTexts = text.querySelectorAll('.continuous-document .transcription-text');
      const [transcription] = letterTexts;
      check(letterTexts.length === 1 && visible(transcription) && transcription.textContent === letter.items.find(item => item.type === 'page').transcription, 'one visible complete transcription');
      check(getComputedStyle(transcription).whiteSpace === 'pre-wrap' && !transcription.querySelector('.continuous-paragraph'), 'preserved whitespace');
      const textMaterial = text.querySelector('.continuous-material');
      if (!textMaterial.open) textMaterial.querySelector('summary').click();
      check(textMaterial.open && !text.querySelector('img'), 'no photographs in Text, including expanded envelope material');
      const envelopeTexts = [...textMaterial.querySelectorAll('.transcription-text')];
      const envelopeItems = letter.items.filter(item => item.type.startsWith('envelope-'));
      check(envelopeTexts.length === 2 && envelopeTexts.every((node, index) =>
        visible(node) && getComputedStyle(node).whiteSpace === 'pre-wrap' &&
        node.textContent === envelopeItems[index].transcription), 'both visible envelope transcriptions preserve whitespace');
      const lineTop = (element, offset) => {
        const range = document.createRange();
        range.setStart(element.firstChild, offset);
        range.setEnd(element.firstChild, offset + 1);
        return range.getBoundingClientRect().top;
      };
      const front = envelopeTexts[0];
      const addressTops = ['Ulf Sandlund', 'Safjällsgatan', '431 39'].map(line => {
        const offset = front.textContent.indexOf(line);
        check(offset >= 0, 'address line present: ' + line);
        return lineTop(front, offset);
      });
      const envelopeLineHeight = parseFloat(getComputedStyle(front).lineHeight);
      check(addressTops.slice(1).every((top, index) =>
        Math.abs(top - addressTops[index] - envelopeLineHeight) < 1), 'address lines are one line apart');
      const greeting = transcription.textContent.indexOf('Hej');
      check(greeting > 0, 'letter greeting present');
      const letterLineHeight = parseFloat(getComputedStyle(transcription).lineHeight);
      check(Math.abs(lineTop(transcription, greeting) - lineTop(transcription, 0) - 2 * letterLineHeight) < 1,
        'intentional blank line before greeting is visible');
      const afterGreeting = transcription.textContent.indexOf('\\n', greeting) + 1;
      check(Math.abs(lineTop(transcription, afterGreeting) - lineTop(transcription, greeting) - letterLineHeight) < 1,
        'body follows greeting on the next line');
      select(originalTab, original, textTab, text);
      const pages = original.querySelectorAll('.original-stage .original-frame');
      check(pages.length === 1 && !original.querySelector('.transcription-text'), 'one original page and no transcription');
      const material = original.querySelector('.continuous-material');
      material.querySelector('summary').click();
      const envelopes = [...material.querySelectorAll('.original-frame')];
      const frames = [...pages, ...envelopes];
      const filenames = ['page-01.jpg', 'envelope-front.jpg', 'envelope-back.jpg'];
      check(frames.length === filenames.length && original.querySelectorAll('img').length === filenames.length, 'page and both envelope photographs, without duplicates');
      for (const [index, frame] of frames.entries()) {
        frame.scrollIntoView({ behavior: 'instant', block: 'center' });
        const image = frame.querySelector('img');
        await image.decode();
        check(visible(image) && image.getAttribute('src') === letter.folder + filenames[index], 'visible original photograph');
        frame.focus({ preventScroll: true });
        frame.click();
        const enlarged = viewerContent.querySelector('img');
        await enlarged.decode();
        check(visible(viewer) && enlarged.src === image.src && enlarged.naturalWidth > 0, 'photograph opens in zoom viewer');
        viewerClose.click();
        check(!visible(viewer) && document.activeElement === frame, 'viewer closes and restores focus');
      }
      check(document.documentElement.scrollWidth <= innerWidth && innerWidth === ${width}, 'reader fits viewport');
      window.scrollTo({ top: 0, behavior: 'instant' });
      select(textTab, text, originalTab, original);
      check(visible(transcription), 'return to Text');
      select(originalTab, original, textTab, text);
      material.open = false;
    })()`);
    console.log(`${id} reader passed at ${width}px`);
  }
  for (const width of [1280, 390, 320]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 }, sessionId);
    await checkSinglePageReader(width, '1977-05-09', '1977-05-07');
    await checkSinglePageReader(width, '1977-06-10', '1977-06-06');
    await evaluate(`(async () => {
      const check = (v, message) => { if (!v) throw Error(message); };
      const letter = letters.find(x => x.id === '1976-10-29');
      renderLetter(letter);
      const view = document.querySelector('.continuous-reading');
      const original = view.querySelector('#original-panel');
      const text = view.querySelector('#transcription-panel');
      const [front, back, ...pages] = letter.items;
      const order = [...pages, front, back];
      view.querySelector('#original-tab').click();
      check(!original.hidden && text.hidden, 'Original');
      original.querySelector('.continuous-material').open = true;
      const scans = [...original.querySelectorAll('.original-frame img')];
      check(scans.length === 7, 'seven scans');
      await Promise.all(scans.map(img => img.decode()));
      scans.forEach((img, i) => {
        check(img.getAttribute('src') === order[i].image, 'image order ' + i);
        if (i < 5) check(img.naturalWidth === 1800 && img.naturalHeight === 2400, 'WebP dimensions');
      });
      check(document.documentElement.scrollWidth <= innerWidth, 'original fits');
      view.querySelector('#transcription-tab').click();
      check(original.hidden && !text.hidden, 'Text');
      text.querySelector('.continuous-material').open = true;
      const blocks = [...text.querySelectorAll('.continuous-text-page')];
      check(blocks.length === 7, 'five pages and two card sides');
      blocks.forEach((block, i) => {
        check(block.querySelector('h2').textContent === order[i].label, 'label ' + i);
        const body = block.querySelector('.transcription-text');
        check(body.textContent === order[i].transcription && getComputedStyle(body).whiteSpace === 'pre-wrap', 'exact text ' + i);
        if (i >= 5) check(block.querySelector('.item-description p').textContent === order[i].description, 'description');
      });
      const art = [...blocks[2].querySelectorAll('.continuous-spatial')];
      check(art.length === 2 && art.every(x => getComputedStyle(x).whiteSpace === 'pre' &&
        getComputedStyle(x).overflowX === 'auto' && getComputedStyle(x).fontFamily.includes('monospace')), 'X layout');
      const notice = view.querySelector(':scope > .letter-additional-section');
      check(notice.offsetHeight && notice.querySelector('p').textContent === sectionPlainText(letter.sections[0].content), 'date and envelope note');
      const notes = [...view.querySelectorAll(':scope > details.letter-summary')];
      const titles = ['Sammanfattning','Iakttagelser','Personer','Platser','Tidsdokument','Humor och berättarteknik','Språk','Reflektion'];
      check(notes.length === titles.length, 'all sections');
      notes.forEach((note,i) => {
        const title = titles[i];
        check(note.querySelector('.letter-collapsible-heading').textContent === title, 'order ' + title);
        check(text.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING, 'after reader');
        note.querySelector('summary').click();
        const content = note.querySelector('.letter-collapsible-content');
        const expected = letter.sections.find(x => x.title === title).content;
        check(note.open && content.offsetHeight && sectionPlainText(content.textContent) === sectionPlainText(expected), title);
      });
      check(notes[2].querySelector('strong') && notes[4].querySelector('strong'), 'emphasis');
      check(document.documentElement.scrollWidth <= innerWidth, 'text and analyses fit');
    })()`);
    console.log('1976-10-29 both tabs, seven images, X layout and eight analyses passed at', width);
  }
});
