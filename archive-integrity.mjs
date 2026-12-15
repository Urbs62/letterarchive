import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual as equal } from "node:util";
import { discoverSources, readSource } from "./archive-import.mjs";

const levels = ["KRITISK", "VIKTIG", "OBSERVATION", "GODKÄND"];
const current = "BEFINTLIG", future = "ÅTERIMPORT";
const photos = entry => [entry.archivePhoto, ...(entry.archivePhotos || [])].filter(Boolean);
const folder = entry => entry.folder?.replace(/\/$/, "") ||
  entry.items?.[0]?.image?.split("/").slice(0, 3).join("/");
const spaces = value => value.replace(/\s+/gu, " ").trim();
const markup = value => spaces(value.replace(/^> ?/gm, "").replace(/\*\*|~~/g, ""));
const structural = /^(brev|letter|kuvert|envelope|bilagor|attachments|transkription|transcription|sammanfattning|summary|vykort|postcard|page \d+|envelope (front|back)|brev \d{4}-\d\d-\d\d|framsida|baksida|vykort till .+|\d{4} – vykort .+)$/i;

function ageAt(date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return;
  const day = new Date(date);
  if (!Number.isFinite(+day) || day.toISOString().slice(0, 10) !== date) return;
  return Number(date.slice(0, 4)) - 1962 - Number(date.slice(5) < "11-13");
}

function checkAge(entry, add) {
  if (!/^Urban(?: Sandlund)?$/i.test(entry.from) || entry.type === "artifact") return;
  const date = ageAt(entry.postmarked) !== undefined ? entry.postmarked : entry.date;
  let age = ageAt(date);
  // Månad räcker för åldern utom i födelsemånaden.
  const month = /^(\d{4}-(?:0[1-9]|1[0-2]))(?:-xx)?$/.exec(date);
  if (month && !month[1].endsWith("-11")) age = ageAt(month[1] + "-01");
  const knownStart = entry.id === "1976-11-14" && entry.senderAge === 13 &&
    date === "1976-11-14" && /troligen/i.test(entry.postmarked);
  if (knownStart || age === undefined) {
    add("OBSERVATION",
      knownStart ? "13 vid skrivstart, 14 vid trolig poststämpel. Kontrollera dateringsprincipen."
        : "Osäkert datum " + date + ". Kontrollera åldern manuellt.");
  } else if (age !== entry.senderAge) {
    add("VIKTIG", "Urban var " + age + " år " + date + " enligt födelsedatum 1962-11-13.");
  }
}

// Matcha samma bild först. En borttagen sida ska inte förskjuta alla jämförelser.
function pairs(before, after, key) {
  const remaining = new Set(after);
  const matches = before.map(item => {
    const match = after.find(x => remaining.has(x) && x.image === item.image);
    remaining.delete(match);
    return [item, match];
  });
  for (const pair of matches) {
    if (pair[1]) continue;
    const candidates = [...remaining].filter(x => key(x) === key(pair[0]));
    if (candidates.length === 1) {
      pair[1] = candidates[0];
      remaining.delete(pair[1]);
    }
  }
  return matches.concat([...remaining].map(item => [undefined, item]));
}

function textDiff(add, category, field, before, after, extraStructure = false) {
  if ((before ?? "") === (after ?? "")) return;
  if (!after) {
    add("KRITISK", category, field, before, after, "Fältet försvinner eller töms. Kontrollera om texten flyttats till ett annat fält.");
  } else if (!before) {
    add(extraStructure ? "OBSERVATION" : "VIKTIG", category, field, before, after,
      extraStructure ? "Tolken skapar ytterligare ett strukturavsnitt." : "Nytt innehåll i fältet. Kontrollera placeringen.");
  } else if (spaces(before) === spaces(after)) {
    add("OBSERVATION", category, field, before, after, "Endast blanksteg eller radbrytningar skiljer. Kontrollera avsiktlig uppställning.");
  } else if (markup(before) === markup(after)) {
    add("OBSERVATION", category, field, before, after, "Skillnad i Markdown-markeringar. Kontrollera citat och överstrykningar.");
  } else {
    const cut = spaces(before).includes(spaces(after));
    add(cut ? "KRITISK" : "VIKTIG", category, field, before, after,
      cut ? "Bara en del av den tidigare texten återstår i fältet." : "Textinnehållet ändras. Jämför ord, tecken och fältindelning.");
  }
}

function compareImages(before, after, group, add) {
  const count = (name, select) => {
    const a = before.filter(select).length, b = after.filter(select).length;
    if (a !== b) add(a > b ? "KRITISK" : "VIKTIG", "Antal", group + "." + name, a, b,
      a > b ? "Färre bildobjekt i arkivposten." : "Fler bildobjekt. Kontrollera ordningen.");
  };
  count("bilder", () => true);
  if (group === "items") {
    count("sidor", x => x.type === "page");
    count("bilagor", x => x.type === "attachment");
  }
  const category = group === "items" ? "Bilder" : "Arkivfoton";
  const oldOrder = before.map(x => x.image), newOrder = after.map(x => x.image);
  if (!equal(oldOrder, newOrder)) add("VIKTIG", category, group + ".ordning", oldOrder, newOrder,
    "Bildlistan ändras. Kontrollera ordning och sidkoppling.");
  const key = x => [x.type, x.page, x.label].join("/");
  for (const [a, b] of pairs(before, after, key)) {
    const field = group + "[" + (a?.image || b?.image || "?") + "]";
    if (b?.type === "page" && b.transcription && a?.transcription !== b.transcription) {
      const merged = before.filter(x => x.type === "page" && x.image !== b.image &&
        x.transcription && !after.find(y => y.image === x.image)?.transcription &&
        b.transcription.includes(x.transcription));
      if (merged.length) add("KRITISK", "Sidindelning", field + ".sidor",
        [a?.page], [b.page, ...merged.map(x => x.page)],
        "Text från andra sidor hamnar här medan deras egna fält töms. Kontrollera rubriker och kodblock.");
    }
    if (!a || !b || a.image !== b.image) {
      add(!b ? "KRITISK" : "VIKTIG", category, field, a?.image, b?.image,
        !b ? "Bildobjektet utgår." : "Ny eller ändrad bildreferens. Kontrollera originalet.");
    }
    for (const k of ["transcription", "description", "observation", "transcriptionNote", "caption", "title"]) {
      const kind = {transcription: "Transkription", description: "Beskrivning", observation: "Iakttagelse", transcriptionNote: "Läsanmärkning",
        caption: "Arkivfoton", title: "Bildtitel"}[k];
      textDiff(add, kind, field + "." + k, a?.[k], b?.[k]);
    }
    if (a && b) for (const k of ["type", "page", "label"]) {
      if (!equal(a[k], b[k])) add(k === "label" ? "OBSERVATION" : "VIKTIG", category,
        field + "." + k, a[k], b[k], "Bildens benämning, typ eller sidnummer ändras.");
    }
  }
}

function compareSections(a, b, add) {
  textDiff(add, "Sammanfattning", "summary", a.summary, b.summary);
  const old = a.sections || [], next = b.sections || [];
  const titles = new Set([...old, ...next].map(x => x.title));
  for (const title of titles) {
    const left = old.filter(x => x.title === title), right = next.filter(x => x.title === title);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const structure = structural.test(title);
      textDiff(add, structure ? "Strukturavsnitt" : "Analys", "sections." + title + "[" + i + "]",
        left[i]?.content, right[i]?.content, structure);
    }
  }
}

export function compareEntry(before, after, source, legacy = []) {
  const findings = [];
  const add = (level, category, field, existing, planned, risk, phase = future, file = source) =>
    findings.push({ id: before.id, file, level, phase, category, field, existing, planned, risk });
  const age = (entry, phase) => checkAge(entry, (level, risk) => {
    if (!findings.some(f => f.category === "Ålder" && f.risk === risk))
      add(level, "Ålder", "senderAge", before.senderAge, after?.senderAge, risk, phase, phase === current ? "letters.json" : source);
  });
  age(before, current);
  if (after && ["senderAge", "from", "date", "postmarked"].some(k => before[k] !== after[k])) age(after, future);
  if (after) {
    const exclude = new Set(["items", "sections", "summary", "archivePhoto", "archivePhotos"]);
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (exclude.has(k) || equal(before[k], after[k])) continue;
      const sort = ["archiveYear", "sortDate"].includes(k);
      const note = k === "folder" || (k === "sortDate" && before.archiveYear === after.archiveYear);
      const risk = k === "id" ? (after.id ? "Arkiv-ID och befintliga länkar kan ändras." : "ID saknas. Importern skulle stoppa.")
        : sort ? "Kontrollera avsiktlig sortering och årsplacering utan att precisera osäkra datum."
        : "Metadata ändras. Kontrollera källans värde och om fältet bevaras.";
      add(note ? "OBSERVATION" : "VIKTIG", sort ? "Sortering" : "Metadata", k, before[k], after[k], risk);
    }
    compareImages(before.items, after.items, "items", add);
    compareImages(photos(before), photos(after), "archivePhotos", add);
    compareSections(before, after, add);
  }
  for (const [entry, phase] of [[before, current], [after, future]]) {
    if (!entry) continue;
    const pages = entry.items.filter(x => x.type === "page").map(x => x.page);
    if (pages.some((p, i) => p !== i + 1)) add("VIKTIG", "Bilder", "sidnummer",
      before.items.filter(x => x.type === "page").map(x => x.page),
      after?.items.filter(x => x.type === "page").map(x => x.page), "Sidnumren följer inte 1, 2, …", phase);
  }
  const observations = [
    ["1976-05-xx", "date", "Endast månad är känd. Bevara osäkerheten och diagrammets blanksteg."],
    ["1978-12-xx", "date", "Känd skrivdag behöver hållas isär från osäker postdag."],
    ["1977-03-29", "date", "Kontrollera sista skrivdag och skrivstart separat."],
    ["1976-09-xx", "folder", "Mappens dag är inte en säker datering."],
    ["1978-09-29", "postmarked", "Kuvertets 29.3.78, septemberdatumet och oktobertexten behöver granskas tillsammans."],
    ["1977-11-03", "id", "Historiskt fragment. Början och slutet saknas enligt källan."],
    ["1977-06-30", "postmarked", "Sista skrivdag används. Kuvertets tillhörighet är osäker."],
    ["1974-08-23", "date", "Brevets inre datum och kuvertets datum behöver bedömas separat."],
  ];
  for (const [id, field, risk] of observations) if (before.id === id)
    add("OBSERVATION", "Specialfall", field, before[field], after?.[field], risk, current);
  const notepad = before.sections?.find(x => x.title === "Anteckningsblock");
  if (notepad && before.items.some(i => i.type === "page" && i.transcription && spaces(notepad.content).includes(spaces(i.transcription))))
    add("VIKTIG", "Specialfall", "sections.Anteckningsblock.tecken", notepad.content.length,
      after?.sections?.find(x => x.title === notepad.title)?.content.length,
      "Sidtext förekommer också i anteckningsblocket. Kontrollera unikt innehåll före omstrukturering.", current);
  if (before.type === "postcard" && before.items.every(i => !i.transcription && i.description))
    add("OBSERVATION", "Specialfall", "items.transcription", before.items.map(i => i.transcription),
      after?.items.map(i => i.transcription), "Endast beskrivningar. Kontrollera om de även innehåller kortets text.", current);
  for (const image of legacy) add("OBSERVATION", "Arkivfoton", "app.js", image,
    after?.id === before.id ? image : undefined, "Kompletterande bild styrs av applikationen. Kontrollera kopplingen vid ID-byte.", current, "app.js");
  for (const item of before.items) {
    if (!item.transcription && !item.description) add("OBSERVATION", "Specialfall", item.image,
      item.transcription, after?.items.find(i => i.image === item.image)?.transcription,
      "Tom text och beskrivning. Kontrollera om bilden ingår i en gemensam transkription.", current);
  }
  return findings;
}

async function exists(file) {
  if (!file) return false;
  try { return (await stat(file)).isFile(); }
  catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

export async function audit(id) {
  const { letters } = JSON.parse(await readFile("letters.json", "utf8"));
  const sources = await discoverSources();
  const app = await readFile("app.js", "utf8");
  const legacy = [...app.matchAll(/["'](letters\/[^"'\n]+\.(?:jpg|jpeg|png|webp))["']/gi)].map(m => m[1]);
  const selected = letters.filter(x => !id || x.id === id);
  if (!selected.length) throw Error(id ? "Okänt arkiv-ID " + id : "Arkivet är tomt");
  const results = [];
  for (const entry of selected) {
    const dir = folder(entry);
    const candidates = sources.filter(s => path.posix.dirname(s) === dir);
    const file = candidates[0] || dir + "/" + entry.type + ".md";
    const findings = [];
    const issue = (level, phase, category, field, existing, planned, risk, affected = file) =>
      findings.push({ id: entry.id, file: affected, level, phase, category, field, existing, planned, risk });
    let planned;
    if (candidates.length !== 1) {
      issue("KRITISK", current, "Källa", "source", candidates, undefined,
        candidates.length ? "Flera möjliga källor. Kontrollera mappen." : "Markdown-källa saknas. Ingen jämförelse möjlig.");
    } else {
      try {
        // Samma serialiserbara objekt som importern bygger, helt i minnet.
        planned = JSON.parse(JSON.stringify(await readSource(file)));
      } catch (error) {
        issue("KRITISK", future, "Källa", "source", file, undefined, "Tolkningen misslyckades. " + error.message);
      }
    }
    const extra = legacy.filter(x => x.startsWith(dir + "/"));
    findings.push(...compareEntry(entry, planned, file, extra));
    if (!entry.id || letters.some(x => x !== entry && x.id === entry.id))
      issue("KRITISK", current, "Identifierare", "id", entry.id, planned?.id, "Saknat eller dubblerat arkiv-ID.", "letters.json");
    if (planned?.id && letters.some(x => x !== entry && x.id === planned.id))
      issue("VIKTIG", future, "Identifierare", "id", entry.id, planned.id, "ID-kollision. Importern skulle stoppa.");
    const paths = obj => [...obj.items, ...photos(obj)].map(i => i.image);
    const old = [...paths(entry), ...extra], next = planned ? paths(planned) : [];
    for (const image of new Set([...old, ...next])) {
      if (await exists(image)) continue;
      const already = old.includes(image);
      issue("KRITISK", already ? current : future, "Bildfil", "image",
        already ? image : undefined, next.includes(image) ? image : undefined,
        already ? "Registrerad bildfil saknas." : "Planerad bildfil saknas. Importern skulle stoppa.", image || file);
    }
    results.push({ id: entry.id, type: entry.type, file, findings, identical: equal(entry, planned) });
  }
  if (!id) for (const file of sources) {
    if (letters.some(x => folder(x) === path.posix.dirname(file))) continue;
    const sourceId = path.posix.basename(path.posix.dirname(file));
    results.push({ id: sourceId, file, findings: [{ id: sourceId, file, level: "VIKTIG", phase: current,
      category: "Källa", field: "source", existing: file, planned: undefined, risk: "Källa utan registrerad arkivpost." }] });
  }
  return results;
}

export function printReport(results, log = console.log) {
  const counts = new Map(), categories = new Map();
  const value = x => x === undefined ? "(saknas)" : JSON.stringify(x);
  for (const { id, file, findings } of results) {
    const level = levels.find(l => findings.some(f => f.level === l)) || "GODKÄND";
    counts.set(level, (counts.get(level) || 0) + 1);
    log("\n" + id + "  " + level + "  " + file);
    for (const f of findings) {
      log("  " + [f.id, f.level, f.phase, f.category, f.file, f.field].join(" | "));
      log("    Befintligt " + value(f.existing) + "\n    Planerat   " + value(f.planned) + "\n    " + f.risk);
      if (!categories.has(f.category)) categories.set(f.category, { entries: new Set(), total: 0 });
      const row = categories.get(f.category);
      row.entries.add(id);
      row.total++;
    }
  }
  log("\nSammanställning för " + results.filter(x => x.type).length + " arkivposter");
  for (const level of levels) log(level + " " + (counts.get(level) || 0));
  log("Kategori | Berörda ID | Fynd");
  for (const [name, row] of categories) log([name, row.entries.size, row.total].join(" | "));
}

const help = "Skrivskyddad jämförelse av letters.json och Markdown från projektroten.\n" +
  "node archive-integrity.mjs --all\nnode archive-integrity.mjs --id 1978-04-17\nnode archive-integrity.mjs --help\n" +
  "Inga filer ändras. Avvikelser rapporteras utan att stoppa körningen.";

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  try {
    if (args.length === 1 && args[0] === "--help") console.log(help);
    else if (args.length === 1 && args[0] === "--all") printReport(await audit());
    else if (args.length === 2 && args[0] === "--id" && args[1]) printReport(await audit(args[1]));
    else throw Error(help);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
