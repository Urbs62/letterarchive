import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { audit, compareEntry, printReport } from "./archive-integrity.mjs";

async function fingerprint() {
  const hash = createHash("sha256");
  async function visit(name) {
    for (const item of (await readdir(name, {withFileTypes: true})).sort((a,b) => a.name.localeCompare(b.name))) {
      const file = name + "/" + item.name;
      hash.update(file + "\0");
      if (item.isDirectory()) await visit(file);
      else hash.update(await readFile(file));
    }
  }
  hash.update(await readFile("letters.json"));
  await visit("letters");
  await visit("archive-finds");
  return hash.digest("hex");
}

test("hela arkivet läses utan ändring av källor, JSON eller bilder", async t => {
  const before = await fingerprint();
  const results = await audit();
  const get = id => results.find(x => x.id === id).findings;
  const critical = (id, field) => get(id).some(x => x.phase === "ÅTERIMPORT" && x.level === "KRITISK" && x.field.includes(field));
  assert.equal(results.length, 66);
  assert.deepEqual(["letter","postcard","artifact"].map(k => results.filter(x => x.type === k).length), [43,16,7]);
  assert.ok(results.every(x => !x.findings.some(f => f.category === "Källa")));
  await t.test("1976-10-29 godkänns och ett nytt bortfall av sidindelningen upptäcks", async () => {
    assert.deepEqual(get("1976-10-29"), []);
    const { letters } = JSON.parse(await readFile("letters.json", "utf8"));
    const letter = letters.find(x => x.id === "1976-10-29");
    const broken = structuredClone(letter);
    const pages = broken.items.filter(x => x.type === "page");
    pages[0].transcription = pages.map(x => x.transcription).join("\n");
    for (const page of pages.slice(1)) page.transcription = "";
    const risks = compareEntry(letter, broken, letter.folder + "letter.md");
    assert.equal(risks.filter(f => f.category === "Transkription" && !f.planned && f.level === "KRITISK").length, 4);
    assert.ok(risks.some(f => f.category === "Sidindelning"));
  });
  for (const [id, from, to, missing] of [
    ["1974-08-23",8,3,"page-03.jpg"],
    ["1978-09-29",7,3,"attachment-03.jpeg"],
    ["1977-09-07",5,4,"attachment-01-front.jpg"],
    ["1975-07-01",3,2,"postcard-back2.jpg"]
  ]) await t.test(id + " bortfall av bildobjekt", () => {
    assert.ok(get(id).some(f => f.field === "items.bilder" && f.existing === from && f.planned === to));
    assert.ok(critical(id,missing));
  });
  await t.test("1977-06-17 framsidan saknar separat text", () => {
    assert.ok(critical("1977-06-17","postcard-front.jpg].transcription"));
  });
  await t.test("1978-unknown-01 endast planerade bildfiler saknas", () => {
    const files = get("1978-unknown-01").filter(x => x.category === "Bildfil");
    assert.equal(files.length, 2);
    assert.ok(files.every(f => f.phase === "ÅTERIMPORT" && f.planned.includes("postcard-")));
  });
  await t.test("1977-06-10 godkänns med 14 år och det tidigare felet upptäcks", async () => {
    const { letters } = JSON.parse(await readFile("letters.json", "utf8"));
    const letter = letters.find(x => x.id === "1977-06-10");
    assert.equal(letter.senderAge, 14);
    assert.deepEqual(get(letter.id), []);
    const previous = { ...letter, senderAge: 15 };
    assert.ok(compareEntry(previous, previous, letter.folder + "letter.md").some(f =>
      f.phase === "BEFINTLIG" && f.category === "Ålder" && f.risk.includes("14 år")));
    assert.ok(get("1976-11-14").some(f => f.category === "Ålder" && f.level === "OBSERVATION"));
  });
  await t.test("sorteringsankare och historisk datering redovisas", () => {
    assert.ok(get("1974-unknown-cycle-path-map").some(f => f.field === "archiveYear" && f.level === "VIKTIG"));
    assert.ok(get("1977-skyltsöndag-farmor-hälsning").some(f => f.field === "sortDate" && f.level === "OBSERVATION"));
    assert.ok(get("1977-03-29").some(f => f.field === "id" && f.planned === "1977-03-12"));
  });
  for (const id of ["1978-04-17","1978-06-12","1978-08-24"]) await t.test(id + " godkänns även separat", async () => {
    assert.deepEqual(get(id), []);
    const single = await audit(id);
    assert.equal(single.length, 1);
    assert.equal(single[0].identical, true);
    assert.deepEqual(single[0].findings, []);
  });
  await assert.rejects(audit("okänd"), /Okänt arkiv-ID/);
  const output = [];
  printReport(results, line => output.push(line));
  assert.match(output.join("\n"), /1978-04-17  GODKÄND/);
  assert.ok(output.includes("Kategori | Berörda ID | Fynd"));
  assert.equal(await fingerprint(), before);
});

test("1978-08-24 bevarar arbetskopians texter och upptäcker förlorade bilageiakttagelser", async () => {
  const { letters } = JSON.parse(await readFile("letters.json", "utf8"));
  const letter = letters.find(l => l.id === "1978-08-24");
  const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  assert.equal(digest(letter.items.map(i => i.transcription)),
    "20f3cce2f58d41ce3456cbc7342d3fec31302a959b70ba49cbba429841cdd042");
  assert.equal(digest(letter.items.map(i => [i.description, i.observation])),
    "b1bca495f03254e6d10bbc0f10c65fe973c939bb741a9a2eacf672908e08d873");
  assert.equal(digest(letter.sections.slice(-5)),
    "a8a083c46c993073139cdcbe3f0e9742a1e965418b5674fb5e52d6cbc91fdd81");
  const broken = structuredClone(letter);
  for (const item of broken.items) delete item.observation;
  const findings = compareEntry(letter, broken, letter.folder + "letter.md");
  assert.equal(findings.filter(f => f.field.endsWith(".observation")).length, 2);
});

const entry = { id:"x", type:"letter", date:"1977-11-13", from:"Urban", senderAge:15,
  items:[{type:"page",page:1,image:"a.jpg",transcription:"ord\nnästa",description:"text"},
    {type:"page",page:2,image:"b.jpg"}],
  sections:[{title:"Personer",content:"Urban"}], archivePhoto:{image:"foto.jpg",caption:"Arkivfoto"} };

test("separata fynd för blanksteg, ord, delvis bortfall och analys", () => {
  for (const [value,level] of [["ord  nästa","OBSERVATION"],["ord\nnästa!","VIKTIG"],["nästa","KRITISK"]]) {
    const next = structuredClone(entry);
    next.items[0].transcription = value;
    next.sections = [];
    const diff = compareEntry(entry,next,"letter.md");
    assert.ok(diff.some(f => f.category === "Transkription" && f.level === level));
    assert.ok(diff.some(f => f.category === "Analys" && f.level === "KRITISK"));
  }
});

test("sidbyte, borttaget arkivfoto och ändrad skrivtyp", () => {
  const next = structuredClone(entry);
  next.items.reverse();
  delete next.archivePhoto;
  next.writingType = "mixed";
  const findings = compareEntry(entry,next,"letter.md");
  for (const field of ["sidnummer","archivePhotos.bilder","writingType"]) assert.ok(findings.some(f => f.field === field));
  assert.ok(!findings.some(f => f.category === "Transkription"));
});

test("ålder följer säker poststämpel och gäller bara Urban", () => {
  for (const [postmarked, from, expected] of [["1977-11-12","Urban",true],["1977-11-13","Urban",false],["1977-11-12","Ulf",false]]) {
    const e = {...entry, postmarked, from};
    assert.equal(compareEntry(e,e,"letter.md").some(f => f.category === "Ålder"), expected);
  }
});
