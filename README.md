# LetterArchive

LetterArchive är ett statiskt, personligt digitalt arkiv för brev och vykort.
Originalbilderna är arkivets huvudmaterial; transkriptionerna gör materialet läsbart och sökbart utan att ersätta
originalen.

Webbplatsen använder endast HTML, CSS och vanlig JavaScript. Den har inga externa
beroenden, ingen analys eller spårning och kan publiceras direkt med GitHub Pages.

## Projektstruktur

```text
letterarchive/
├── index.html       Sidans semantiska grundstruktur
├── style.css        All formgivning och responsiv layout
├── app.js           Läser data och renderar arkiv- och brevvy
├── archive-markdown.mjs  Parser för letter.md och postcard.md
├── letters.json     Metadata, arkivdelar, transkriptioner och beskrivningar
├── README.md
└── letters/
    └── ÅÅÅÅ/
        └── ÅÅÅÅ-MM-DD/
            ├── envelope-front.jpg
            ├── envelope-back.jpg
            ├── page-01.jpg
            ├── attachment-01.jpg
            └── …
```

## Dokumenttyper

Varje nytt arkivobjekt har `type: "letter"` eller `type: "postcard"`. Poster utan
dokumenttyp, samt äldre poster där `type` är `handwritten`, `typewritten` eller
`mixed`, normaliseras automatiskt till `letter`. Den äldre skrivstilen bevaras
som `writingType`. Nya poster använder därför exempelvis:

```json
{
  "type": "letter",
  "writingType": "handwritten"
}
```

Dokumenttypernas etikett, förhandsbild och beteende samlas i registret
`documentTypes` i `app.js`, så fler typer kan läggas till utan att ändra den
befintliga brevlogiken.

## Hur brev lagras

### Standard för `letter.md`

Nya källfiler ska ha följande huvudrubriker i denna ordning:

```md
# Metadata

# Envelope Front

# Envelope Back

# Page 1

# Page 2

# Attachments

# Sammanfattning
```

Lägg till eller ta bort numrerade sidrubriker efter brevets verkliga antal
sidor. `# Attachments` ska finnas före sammanfattningen även om brevet saknar
bilagor. `# Sammanfattning` ska alltid vara dokumentets sista huvudavsnitt.

Webbplatsen läser den importerade informationen från `letters.json`, där
sammanfattningen ligger i fältet `summary` och brevdelarna i `items`. Dessa fält
identifieras efter namn och är därför oberoende av om en äldre `letter.md` har
sammanfattningen före eller efter brevdelarna. Båda strukturerna kan därmed
fortsätta användas vid import; den ovanstående ordningen är standard för nya
filer.

För brevet med arkiv-ID `1976-09-xx` är `1976-09-05` ett arkivmappnamn,
inte belägg för en verifierad poststämpel den 5 september. Brevet påbörjas
den 27 augusti 1976, fortsätter in i september och har okänd poststämpel.

Varje brev har ett objekt i `letters.json`. Där finns datum, avsändare,
mottagare, avsändarens ålder, brevtyp och en ordnad lista `items`. Varje post i
listan är en egen arkivdel: kuvertets framsida, kuvertets baksida, en brevsida
eller en bilaga. Kuvert och bilagor behandlas som fullvärdiga objekt i samma
visare, inte enbart som metadata eller miniatyrbilder.

Varje arkivdel kan innehålla:

```json
{
  "type": "envelope-front",
  "label": "Kuvert framsida",
  "image": "letters/1975/1975-05-29/envelope-front.jpg",
  "transcription": "",
  "description": ""
}
```

`type` är `envelope-front`, `envelope-back`, `page` eller `attachment`.
Brevsidor har dessutom ett numeriskt `page`-fält. En bilaga är fysiskt material
som hör till brevet men inte är en vanlig brevsida, exempelvis en teckning, lös
anteckning, karta eller ett fotografi. Bilagor räknas därför inte in i brevets
sidantal. Arkivkortet visar i stället ett separat antal bilagor när det finns
minst en.

En bilaga kan ha ett valfritt kort `title`:

```json
{
  "type": "attachment",
  "label": "Bilaga 1",
  "title": "Labyrint",
  "image": "letters/1978/1978-xx-xx/attachment-01.jpg",
  "transcription": "",
  "description": "Handritad labyrint där uppgiften är att hitta en kamera och ett hundben."
}
```

Äldre objekt utan `title` fortsätter att fungera. Bilagans läsbara text läggs i
`transcription`, precis som för andra objekt. `transcription` innehåller en
ordagrann återgivning av läsbar text. Stavning, grammatik och äldre uttryck ska
inte moderniseras eller korrigeras. `description` hålls separat och kan beskriva
eller förklara exempelvis en teckning, ett spel, ett fotografi eller
instruktionerna till en bilaga. Båda fälten är frivilliga och kan lämnas tomma
medan materialet bearbetas.

Ofullständiga demotranskriptioner kan märkas med `transcriptionStatus` och
`transcriptionNote`. Allt innehåll som hör till ett enskilt brev ska ligga i
`letters.json`, inte i HTML- eller JavaScript-filerna.

Bilderna ligger under `letters/<år>/<datum>/`. Datum används i ISO-format:
`ÅÅÅÅ-MM-DD`. Kuvertbilder heter `envelope-front.jpg` och
`envelope-back.jpg`. Brevsidor numreras med två siffror: `page-01.jpg`,
`page-02.jpg` och så vidare. För bilagor rekommenderas `attachment-01.jpg`,
`attachment-02.jpg`, `attachment-03.jpg` och så vidare. Namnmönstret är en
rekommendation, inte ett krav; sökvägen i objektets `image`-fält är alltid
styrande.

En brevsida kan ange en lokal bildlänk, exempelvis
`![Original](derived/sheet-01.webp)`, direkt under `## Sida 1` och före
`### Transcription`. Importören använder då den bilden i stället för
standardnamnet. För samlingsfotografier kan separata utsnitt
användas som sidbilder medan originalfotografierna bevaras. Brevet
`1976-12-30` har en dokumenterad bildkoppling och ett återskapningsskript
i sin `derived/`-mapp. Redaktionella avsnitt kan länka till verifierade
arkivposter med `[länktext](#brev/arkiv-id)`.

Objektens ordning i `items` styr läsordningen exakt. Original- och textvyn,
föregående/nästa-knapparna samt tangentbords- och svepnavigeringen följer samma
ordning oavsett objekttyp.

Sidan visar en tydlig platshållare om en bild ännu inte finns.

## Lägg till ett brev manuellt

1. Skapa en mapp, exempelvis `letters/1976/1976-08-03/`.
2. Lägg originalbilderna i mappen enligt namnkonventionen ovan.
3. Lägg till ett nytt objekt i listan `letters` i `letters.json`.
4. Ange varje kuvertsida, brevsida och bilaga i `items` i den ordning de ska
   visas. Ange `type`, svensk `label`, sökvägen `image` och, för en brevsida,
   dess sidnummer i `page`. En bilaga kan dessutom ha ett kort `title`.
5. Lägg den ordagranna texten i arkivdelens eget `transcription`-fält. Lägg en
   eventuell förklaring av visuellt material separat i `description`.
6. Kontrollera att `id`, `date` och `folder` stämmer överens och att JSON-filen
   är giltig.

Ett brevs `writingType` kan vara `handwritten`, `typewritten` eller `mixed`, vilka visas
som Handskrivet, Maskinskrivet respektive Blandat i gränssnittet.

### Kontextuella arkivfoton

Beslut fastställt med Ulf 2026-10-05: kontextuella arkivfoton är kompletterande
arkivmaterial och hör inte till det ursprungliga fysiska brevet. Den föredragna
placeringen är efter hela brevläsaren, inklusive kuvert och övrigt brevmaterial,
och före sammanfattning och analys. Fotona ska vara visuellt och strukturellt
åtskilda från transkriberingen även när de anknyter till ett särskilt textavsnitt.
Behåll det separata fotokortet, bildtexten och möjligheten att förstora bilden.
1974-09-17 följer detta beslut. Befintlig lagring och hantering av
kompletterande bilder enligt nedan är oförändrad.

Ett brev med `Läsläge: sammanhängande` i sina Markdown-metadata visar hela
transkriptionen med bevarade radbrytningar under **Text** och sidbilderna
under **Original**. Ett `# Kompletterande arkivfoto` visas under läsaren,
före sammanfattningen. I Markdown följs avsnittsrubriken av en underrubrik (`##`),
en lokal Markdown-bildlänk och en bildtext, med en tom rad mellan delarna.
Importören sparar fotot som `archivePhoto`, separat från brevets fysiska delar
i `items`.

### Kompletterande arkivbilder

En arkivdel kan ha `relatedImages`, en lista med `label`, `image`, `caption`
och valfritt `afterText`. Bilderna visas separat under den valda originalbilden
och efter den angivna texten i transkriptionen (annars efter sidans text).
De använder arkivets befintliga bildvisare och räknas inte som originalsidor
eller fysiska bilagor. Lägg bildfilerna i försändelsens `related/`-mapp och
bevara `relatedImages` i `letters.json` vid eventuell ny import av brevtexten.

## Hur vykort lagras

Ett vykort använder `postcard.md` och har två bildobjekt, `front` och `back`.
Bilderna heter `postcard-front.jpg` och `postcard-back.jpg`; inga `page-01`-bilder
förväntas. Ett minimalt objekt i `letters.json` ser ut så här:

```json
{
  "id": "1978-07-01-postcard",
  "date": "1978-07-01",
  "from": "Urban",
  "to": "Ulf",
  "senderAge": 15,
  "type": "postcard",
  "folder": "letters/1978/1978-07-01-postcard/",
  "summary": "En kort sammanfattning.",
  "items": [
    { "type": "front", "label": "Front", "image": "letters/1978/1978-07-01-postcard/postcard-front.jpg", "description": "" },
    { "type": "back", "label": "Back", "image": "letters/1978/1978-07-01-postcard/postcard-back.jpg", "transcription": "" }
  ]
}
```

Om `items` utelämnas skapar normaliseringen automatiskt fram- och baksida från
`folder` och de standardiserade filnamnen.

`archive-markdown.mjs` accepterar både `letter.md` och `postcard.md` och returnerar
samma datastruktur som används i `letters.json`. Filnamnet avgör dokumenttypen.
Ett vykort använder huvudrubrikerna `# Front`, `# Back`, `# Transcription` och
`# Summary`; `## Date`, `## From`, `## To` och `## Sender Age` används som
metadata. Parsern kan även kontrolleras direkt:

```sh
node archive-markdown.mjs letters/1977/1977-06-10/letter.md
node archive-markdown.mjs letters/1978/1978-07-01-postcard/postcard.md
```

## Fristående arkivfynd

Arkivfynd lagras i `archive-finds/<objektmapp>/artifact.md` med bilderna i samma
mapp. De importeras som `type: "artifact"` till den befintliga listan `letters`
i `letters.json`. De visas som **Arkivfynd** bland övriga objekt i respektive
årsgrupp och använder samma detaljvy, textläge och bildvisare. Arkivet har inga
separata typfilter; alla tre dokumenttyperna visas tillsammans.

Metadata skrivs som `Namn: värde` före första huvudrubriken eller under
`# Metadata`. Alla metadatafält bevaras och visas i detaljvyn. `Titel:` är
valfritt; annars används den första innehållsrubriken som titel. Exempel:

```md
Datum: Efter 1977-04-08
Typ: Arkivfynd

# Karta

## Skrivskyddad integritetskontroll

Kör från projektroten före en planerad import eller modernisering.
Använd `--id` för en enskild post och `--all` för hela arkivet.

```sh
node archive-integrity.mjs --help
node archive-integrity.mjs --id 1978-04-17
node archive-integrity.mjs --all
```

Verktyget använder importerns `discoverSources` och `readSource`. Det jämför
det serialiserbara resultatet i minnet med `letters.json` och skriver bara
till terminalen. Det kör ingen import och är fristående från importern.
Rapporten innehåller hela fältvärden, även personuppgifter. Radbrytningar
visas som `\n` eller `\r\n`. `(saknas)` skiljer ett utelämnat fält från tom text.

**BEFINTLIG** gäller dagens arkiv. **ÅTERIMPORT** visar vad Markdown-tolken
skulle producera, även om importen senare skulle stoppas av exempelvis
ett tomt ID eller en saknad bild. Jämför båda källorna med originalet vid
osäkerhet. Ingen av källorna ges automatiskt företräde.

| Nivå | Betydelse |
|---|---|
| KRITISK | Risk för förlust, exempelvis ett tömt textfält, en saknad bild eller flera sidor som hamnar i samma fält. |
| VIKTIG | Ändrat innehåll, metadata, ordning eller struktur som behöver granskas. |
| OBSERVATION | Formatering, äldre representation eller dokumenterat specialfall. Kontrollera även avsiktliga mellanrum. |
| GODKÄND | Inga fynd inom de utförda kontrollerna. |

Varje post räknas en gång på sin högsta nivå. Kategorierna visar både
antal berörda ID och antal enskilda fynd. Samma ID kan ingå i flera kategorier.
Slutkod 0 betyder att kontrollen genomfördes, även om den gav fynd.
Felaktiga argument, okänt ID och körfel ger slutkod 1.

### Omfattning och begränsningar

- Källor matchas via arkivmappen. Hela körningen letar även efter källor
  utan registrerad post. Bilder matchas först på sökväg, därefter på en
  entydig kombination av typ, sida och etikett. Granska byten av både
  filnamn och etikett manuellt.
- Tomma fält kan betyda att text flyttats. Verktyget kan inte avgöra om
  informationen finns kvar under andra rubriker i rå Markdown. Jämförelsen
  känner igen blanksteg, radslut och vissa citat-, fetstils- och
  överstrykningsmarkeringar. Den avgör inte vilka tecken som är historiskt riktiga.
- Bildkontrollen verifierar filer och referenser, inklusive äldre fasta
  fotosökvägar i `app.js`. Den avkodar inte bilder, granskar inte motiv eller
  bildkvalitet och inventerar inte orefererade filer.
- Urbans ålder räknas från 1962-11-13 utifrån säker poststämpel eller
  arkivdatum. Känd månad räcker utom i november. Osäkra datum och
  dokumenterade undantag kräver bedömning. Arkivfyndens sorteringsankare
  jämförs separat från datumtexten.
- Testerna använder arkivläget 2026-12-14 som referens. Uppdatera
  förväntningarna när en avvikelse åtgärdats eller nya poster tillkommit.

Kör testerna med Node 24 och läsrättighet i projektet utan filskrivning.

```sh
node --permission --allow-fs-read=. --test --test-isolation=none archive-integrity.test.mjs archive-markdown.test.mjs
```

### Jämförelse med integritetsrapporten 2026-12-14

På rapportens 66 poster gav kontrollen 19 kritiska, 15 viktiga, 15 med
observationer och 17 godkända. Alla sju manuellt prioriterade riskposter
ingår i de 19. Även enstaka tömda fält och uteblivna bildfiler i det
planerade resultatet får kritisk nivå, oavsett om informationen kan
återfinnas på annan plats. 24 objekt var helt identiska vid jämförelsen.
Även identiska objekt kan ha befintliga fel eller dokumenterade specialfall.

## Översikt

Text på första bilden.

## Detalj

Text på andra bilden.

# Sammanfattning

Sammanfattning av fyndet.

# Iakttagelser

Analys av materialet.
```

Innehållets huvudrubrik är fri. Underrubrikerna under den första
innehållsrubriken blir bilddelar i Markdown-ordning. Övriga huvudavsnitt,
inklusive egna analysavsnitt, bevaras. `Sammanfattning`, `Iakttagelser`,
`Personer` och `Platser` är valfria. Transkriptionernas radbrytningar,
avdelare och specialtecken bevaras; CRLF normaliseras till LF i importerad
text. `### Transkription` och `### Beskrivning` kan användas för att hålla
text och bildbeskrivning separata.

Alla JPG/JPEG-, PNG-, WebP- och GIF-bilder direkt i objektmappen upptäcks.
Filnamn sorteras naturligt (`bild-2` före `bild-10`), med `front`/`framsida`
före motsvarande `back`/`baksida`. Bilddelarna kopplas till bilderna i denna
ordning. För andra namn eller en särskild koppling kan varje underrubrik
innehålla en bildlänk, exempelvis `![Översikt](karta-stor.jpg)`. Då styr länken
vilken bild som hör till texten. Sådana bildlänkar kan även användas under
andra innehållsrubriker. Extra bilder visas efter textens bilddelar som
`Bild N`. Det finns ingen gräns på två bilder; även fynd utan bilder stöds.

`dateLabel` bevarar datumtexten ordagrant, exempelvis `Efter 1977-04-08`,
`1977`, `1977-04` eller `Okänt`. Ett separat `sortDate` använder den första
dateringen i texten som sorteringsankare, med endast den precision som finns
i källan. Årtalet används för årsgruppering. Ankaret är inte ett fastställt
datum för föremålet och visas inte som sådant. Utan årtal hamnar fyndet under
`Okänt år`. Befintliga brev och vykort behåller sin datumvisning och ordning.

```sh
# Lista källfiler under både letters/ och archive-finds/:
node archive-import.mjs --list

# Förhandsgranska en post utan att skriva:
node archive-markdown.mjs archive-finds/1977-unknown-intelligenstest/artifact.md

# Importera den angivna posten till letters.json:
node archive-import.mjs --write archive-finds/1977-unknown-intelligenstest/artifact.md
node archive-import.mjs --replace letters/1977/1977-06-30/letter.md 1977-06-30
```

Importen lägger endast till den angivna posten och vägrar skriva över ett
befintligt id. Den importerar inte om andra källfiler och bevarar därmed
tidigare manuella kompletteringar. Arkivfyndets id hämtas från objektmappen.

Kontroller (inget byggsteg behövs):

```sh
node --test archive-markdown.test.mjs archive-artifact.test.mjs
node archive-browser-test.mjs
```

Webbläsartestet använder installerad Chrome på Windows utan npm-beroenden.
Ange `LETTERARCHIVE_BROWSER` för en annan Chromium-installation. Det startar
en tillfällig lokal server och en separat webbläsarprofil i systemets tempmapp.

## Visa webbplatsen lokalt

Eftersom JavaScript läser `letters.json` med `fetch` behöver projektet öppnas
via en lokal webbserver, inte direkt som en `file://`-adress. Starta alltid
den lokala webbservern med:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory "C:\Users\urban\Projects\letterarchive"
```

Öppna applikationen på `http://127.0.0.1:8000/`.

Detta är standard vid all lokal testning, även när Codex arbetar i en enskild
brevmapp. Den uttryckliga serverroten gör att applikationen öppnas korrekt
oavsett aktuell arbetskatalog. Använd inte VS Code Live Server på port 5500
för dessa tester.

För GitHub Pages behövs inget byggsteg; publicera filerna från projektets rot.
