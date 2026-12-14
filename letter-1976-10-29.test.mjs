import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { readSource } from "./archive-import.mjs";

const folder = "letters/1976/1976-10-29/";
const file = folder + "letter.md";
const letter = JSON.parse(JSON.stringify(await readSource(file)));
const hash = data => createHash("sha256").update(data).digest("hex");

test("1976-10-29 metadata and seven registered objects", async () => {
  const { letters } = JSON.parse(await readFile("letters.json", "utf8"));
  assert.deepEqual(letters.filter(x => x.id === "1976-10-29"), [letter]);
  assert.equal(letter.date, "1976-10-29");
  assert.equal(letter.writtenDate, "1976-10-27");
  assert.equal(letter.postmarked, "Otydlig (slutet av oktober 1976)");
  assert.match(letter.sections[0].content, /uppskattat utifrån brevets innehåll/);
  assert.equal(letter.senderAge, 13);
  assert.equal(letter.readerLayout, "continuous");
  assert.equal(letter.writingType, "typewritten");
  assert.deepEqual([letter.from, letter.to, letter.fromPlace, letter.toPlace],
    ["Urban Sandlund", "Ulf Sandlund", "Piteå", "Mölndal"]);
  assert.deepEqual(letter.items.map(x => x.label), ["Vykortets framsida", "Vykortets baksida med kuvert",
    "Sida 1", "Sida 2", "Sida 3", "Sida 4", "Sida 5"]);
  assert.deepEqual(letter.items.map(x => x.image.slice(folder.length)), ["envelope-front.jpg", "envelope-back.jpg",
    ...[1,2,3,4,5].map(n => "derived/page-0" + n + ".webp")]);
});

test("original photographs and WebP references", async () => {
  const originals = await Promise.all(letter.items.map(async item => {
    const source = item.image.replace("derived/", "").replace(".webp", ".jpg");
    if (item.type === "page") assert.equal((await readFile(item.image)).toString("ascii", 8, 12), "WEBP");
    return hash(await readFile(source));
  }));
  assert.deepEqual(originals, [
    "8a508c788273b33dc94ba041eaae1e1aa41ec7c006339074865ccadebd7fb869",
    "87f649f32d68814219dd2dde5e314e5a3a921681ff955dd6f0d4b8682d3b1886",
    "6ec506426055f01a09299c3ce4f014e585d8e648747ca8243622d799aa90346a",
    "ec8d74b9fd5361db5379e523b26e1a007ae2cae116e05cb5cdaa31bde4644f50",
    "c3306f1efaaa2e308d6cd69b6ec95565c6449f7c91a9450052198eacd32b5b53",
    "e16930cc184c6e724e0481eade3d77e396d9349f3a406e64b02c634169b32780",
    "acc29bb59877dc1270c573f46e1ae83c6cf4a6e95b3bc4920b7d2262a28fdbfa"
  ]);
});

test("verbatim card fields from JSON and five reviewed Markdown page bodies including indentation", () => {
  assert.deepEqual(letter.items.map(x => hash(x.transcription)), [
    "9c7393f11473c705781b4729bdff1d5f19411a51b01870df66024fcc7cb5684a",
    "cd0c3e6565c71307b7cbd90f3ba57c99d83ea6fb0d46944f6ef1e6b7f53761b7",
    "48837c30f22fc97ed5f33d6342aea8ba01e2b22e888c43ad68ab1b8b2b21c51a",
    "17af66e4b38dcef1d554d5201380c5de6b0d32a4ec0c5e066d3df0238b6bf59b",
    "e6faf8816f9640c863d96f9e1018c0d55352b600746b60d29a62790c55036f42",
    "c3032a9a32b280dc83e643bd618137c896d2a5d502607c0e6cf4d8abfc3bd126",
    "feca4fd4a82ef5f47a0ca1514a6e402a6b0af640d1e519131851e6570ca26dd6"
  ]);
  assert.deepEqual(letter.items.slice(0, 2).map(x => hash(x.description)), [
    "b3bed9b579fe537bca470b7587bc607e1ead7e6157ae8ae6d2c06898ab95e986",
    "690976c7fd9bcbde2e071246263590fda200d8bfb1b5043678e0eec431a5120c"
  ]);
  const content = title => letter.sections.find(x => x.title === title).content;
  assert.equal(hash(content("Vykort")), "4929506bad45bc192d1b9e37f31b225e6ded56253f38ef21ececb410f1784e64");
  assert.equal(hash(content("Arkivnotis").split("\n\n").at(-1)), "8c2b522da6fdb02c6585bbf9212b4124ce46f19678890f028041d00a553b1c1c");
  assert.equal(hash(content("Bilagor")), "d8f3ce36768f6dc323fe6afacdf2a272d8048b57c3769d4facda3ace2641dbef");
});

test("eight analyses retain their headings, exact Markdown and imported contents", async () => {
  const source = (await readFile(file, "utf8")).replaceAll("\r\n", "\n");
  assert.equal(hash(source.slice(source.indexOf("# Sammanfattning"))), "e22d0534871fda942a0011edb6af5233d62a53a837db14cba7bbaad486d8cf44");
  const analyses = letter.sections.slice(-8);
  assert.deepEqual(analyses.map(x => x.title), [
    "Sammanfattning",
    "Iakttagelser",
    "Personer",
    "Platser",
    "Tidsdokument",
    "Humor och berättarteknik",
    "Språk",
    "Reflektion"
  ]);
  assert.equal(hash(JSON.stringify(analyses)), "0ee3e6fd36a9e5223e129525bcea6348893970649ac26b71f415f177ab24dbdd");
  assert.equal(letter.summary, analyses[0].content);
});
