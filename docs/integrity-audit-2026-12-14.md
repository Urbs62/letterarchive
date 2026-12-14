# Integritetsrapport – LetterArchive

**Kontrolldatum 14 december 2026**  
**Omfattning:** Hela den aktuella lokala arbetskopian.  
**Arbetssätt:** Skrivskyddad kontroll med befintlig Markdown-tolkning och kompletterande jämförelser i minnet.

## 1. Sammanfattning

Arkivet är överlag välbevarat. Samtliga registrerade arkivposter har en motsvarande Markdown-källa, och samtliga registrerade bilder finns på disk.

Den största risken inför fortsatt modernisering är att äldre Markdown-strukturer inte alltid tolkas korrekt av dagens importer. En okontrollerad återimport skulle därför kunna medföra informationsförlust även när informationen finns kvar i källfilen.

**Jag har inte identifierat något ytterligare fall där en hel brevtranskription saknas i Markdown på samma sätt som tidigare för 1978-04-17.** Däremot finns delvisa innehållsskillnader, avvikande beskrivningar och flera betydande importrisker.

### Huvudresultat

| Kontroll | Resultat |
|---|---:|
| Granskade brev | 43 |
| Granskade vykort | 16 |
| Granskade Arkivfynd | 7 |
| **Totalt granskade arkivposter** | **66** |
| Motsvarande Markdown-källor | 66 |
| Registrerade bildobjekt i `items` | 400 |
| Registrerade brevsidor | 236 |
| Registrerade bilageobjekt | 37 |
| Befintliga transkriptionsfält med innehåll | 370 |
| Befintliga beskrivningsfält med innehåll | 132 |
| Bildfiler i arkivmapparna | 430 |
| Saknade registrerade bildfiler | **0** |
| Arkivposter utan källfil | **0** |
| Källfiler utan arkivpost | **0** |
| Dubblerade arkiv-ID | **0** |
| Bekräftade felaktiga åldersuppgifter för Urban | **1** |

### Viktigaste fynden

1. **1976-10-29** har ett allvarligt Markdown-tolkningsproblem som påverkar fem brevsidor.
2. **1974-08-23** skulle vid direkt återimport förlora kopplingarna till kuvertet och samtliga tre brevsidor.
3. **1978-09-29** skulle vid direkt återimport förlora fyra registrerade bildobjekt.
4. **1977-09-07** riskerar att förlora den separata representationen av innerkuvertets båda sidor.
5. **1977-06-10** har fel ålder för Urban i både Markdown och JSON.
6. **1978-04-17 är åtgärdat och verifierat.**

---

# 2. Moderniseringsstatus

Jag har utgått från hur applikationen faktiskt väljer Continuous Reader, inklusive både den äldre listan över individuellt aktiverade brev och den nyare metadataegenskapen `readerLayout`.

| Arkivtyp | Continuous Reader | Ej Continuous Reader | Totalt |
|---|---:|---:|---:|
| Brev | 33 | 10 | 43 |
| Vykort | 0 | 16 | 16 |
| Arkivfynd | 0 | 7 | 7 |
| **Totalt** | **33** | **33** | **66** |

**76,7 procent av breven** använder nu Continuous Reader.

Vykort och Arkivfynd följer sina egna visningsmodeller. Att de inte använder Continuous Reader klassificeras inte som ett fel.

Av de 33 moderniserade breven använder 26 den äldre individuella aktiveringen och 7 den nyare metadataaktiveringen.

## Återstående brev

| Brev | Särskilt att beakta |
|---|---|
| 1975-08-13 | Maskinskriven experimentell textplacering |
| 1976-05-05 | Betygstabell och överstrykningar |
| 1976-10-29 | Avvikande Markdown, vykortskonstruktion och grafisk text |
| 1977-09-07 | Separat innerkuvert |
| 1978-08-24 | Labyrint och bilagor |
| 1978-09-25 | Avslutande separat lapp |
| 1979-04-30 | Anteckningsblock, 18 sidor och dubblerad textrepresentation |
| 1980-01-22 | Versrader, överstrykningar och biorytmbilaga |
| 1980-03-11 | Datorutskrift, citerad text och blandad skrivtyp |
| 1980-12-29 | Formler, teckningar och särskild textplacering |

---

# 3. Sammanställning av avvikelser

Följande antal avser berörda arkivposter inom respektive kategori, om inget annat anges. En arkivpost kan förekomma i flera kategorier.

| Kategori | Antal | Bedömning |
|---|---:|---|
| Bekräftat helt saknade brevtranskriptioner i Markdown | 0 | Godkänt |
| Transkriptionsskillnader vid befintlig tolkning | 21 | Blandad |
| Skillnader i beskrivningsfält | 15 | Blandad |
| Avvikande transkriptionsanmärkning | 1 | Viktig |
| Avvikande bilagerubriker/titlar | 2 | Viktig |
| Avvikande bildkopplingar vid ny tolkning | 7 | Kritisk/viktig |
| Metadataavvikelser vid ny tolkning | 32 | Blandad |
| Markdown-källor där tolken inte producerar något ID | 12 | Viktig |
| Markdown-källor där tolken producerar annat ID | 4 | Viktig |
| Bekräftat felaktig ålder för Urban | 1 | Viktig |
| Sammanfattningar med avvikande fältrepresentation | 6 | Blandad |
| Övriga befintliga JSON-avsnitt med enbart blankstegsskillnader | 3 | Observation |
| Saknade registrerade bilder | 0 | Godkänt |
| Orefererade bildfiler efter hänsyn till kända original | 3 | Observation |
| Dubblerade arkivposter eller identifierare | 0 | Godkänt |
| Dubblerade bildinnehåll bland de 400 registrerade bildobjekten | 0 | Godkänt |

En fullständig objektjämförelse mellan nuvarande JSON och resultatet av befintlig Markdown-tolkning gav följande resultat.

| Resultat | Antal |
|---|---:|
| Fullständigt identiska arkivobjekt | 24 |
| Någon skillnad i objektstruktur eller innehåll | 42 |
| Identiska `items` inklusive innehåll och bildkopplingar | 41 |
| Någon skillnad i `items` | 25 |

De 42 avvikande objekten innebär inte att 42 arkivposter är felaktiga. I många fall handlar det om hur äldre arkivposter representerar metadata, rubriker och kompletterande avsnitt.

---

# 4. KRITISKA avvikelser

Jag klassificerar följande **sju arkivposter som kritiska inför en okontrollerad återimport**. Informationen finns fortfarande helt eller delvis bevarad i arkivet.

## K1. Brev 1976-10-29

**Berörda filer**

- [letter.md](letters/1976/1976-10-29/letter.md)
- [letters.json](letters.json)

**Avvikelse**

Markdown-filen innehåller en ensam öppnande kodblocksmarkering med tre bakåtvända apostrofer. Den påverkar tolkningen av efterföljande rubriker.

Dessutom använder brevet en äldre kombination av vykort, kuvert och brevtext.

| Objekt | Befintlig JSON | Ny Markdown-tolkning |
|---|---:|---:|
| Registrerade bildobjekt | 7 | 5 |
| Brevsida 1, tecken | 1 656 | 16 610 |
| Brevsida 2, tecken | 2 621 | 0 |
| Brevsida 3, tecken | 1 987 | 0 |
| Brevsida 4, tecken | 1 835 | 0 |
| Brevsida 5, tecken | 1 898 | 0 |

De fyra senare sidorna finns i Markdown men fördelas inte korrekt av tolken. Även sammanfattningen påverkas.

**Risk vid import:** Mycket hög. Felaktig sidindelning, bortfall av material och sammanblandning av text och analys.

**Rekommenderad åtgärd:** Behandla brevet som ett separat återställnings- och strukturprojekt före modernisering. Jämför varje sida, vykortssida och beskrivning individuellt. Bevara särskilt den grafiska X-formationen på sida 3.

---

## K2. Brev 1974-08-23

**Berörda filer**

- [letter.md](letters/1974/1974-08-23/letter.md)
- `attachments/attachment-02.jpg`
- `letters.json`

**Avvikelse**

Det befintliga arkivobjektet har åtta bildobjekt.

- Två kuvertsidor.
- Tre brevsidor.
- Tre bilagor.

Den befintliga Markdown-tolkningen identifierar endast de tre bilagorna.

Orsaken är bland annat en äldre rubrikstruktur med `# Envelope Front`, `# Envelope Back` och `# Page 1` i stället för den nu etablerade strukturen.

Dessutom finns en verklig stavningsskillnad i bilaga 2.

| Källa | Text |
|---|---|
| JSON | `Ett tugggumm och` |
| Markdown | `Ett tugggummi och ett märke` |

Radbrytningen skiljer sig också.

Kuvertets poststämpeldatum och ett datum i själva brevet är sedan tidigare dokumenterade som motstridiga.

**Risk vid import:** Mycket hög. Fem bildobjekt riskerar att försvinna ur arkivposten. Bilagornas transkriptioner och beskrivningar riskerar att blandas samman.

**Rekommenderad åtgärd:** Kontrollera bilaga 2 mot originalbilden innan stavningen fastställs. Modernisera källstrukturen med alla åtta objekt och bevara datumosäkerheten.

Brevet använder redan Continuous Reader. Risken gäller framför allt framtida återimport.

---

## K3. Brev 1978-09-29

**Berörda filer**

- [letter.md](letters/1978/1978-09-29/letter.md)
- `page-02.jpeg`
- `attachments/attachment-01.jpeg`–`attachment-03.jpeg`
- `letters.json`

**Avvikelse**

| Objekt | JSON | Markdown-tolkning |
|---|---:|---:|
| Kuvertsidor | 2 | 2 |
| Brevsidor | 2 | 1 |
| Bilagor | 3 | 0 |
| Totalt | 7 | 3 |

Den samlade brevtranskriptionen finns bevarad och överensstämmer exakt med den befintliga transkriptionen för sida 1.

Sida 2 har avsiktligt ingen separat transkription i JSON. Brevtexten följer en särskilt angiven läsordning mellan de fysiska sidorna.

En separat `transcriptionNote` finns i JSON och motsvarande anmärkning finns i Markdown, men tolken återskapar inte fältet.

Det finns också en dokumenterad datumkonflikt.

- Metadata anger 1978-09-29.
- Kuvertets transkription anger `29.3.78`.
- Brevtexten innehåller avsnitt daterade så sent som 1978-10-07.

**Risk vid import:** Mycket hög. Fyra bildobjekt och en särskild läsanmärkning kan försvinna.

**Rekommenderad åtgärd:** Skapa senare en uttrycklig representation av samtliga sju objekt med bibehållen gemensam transkription. Utred datumkonflikten separat utan att automatiskt välja något datum som korrekt.

---

## K4. Brev 1977-09-07

**Berörda filer**

- [letter.md](letters/1977/1977-09-07/letter.md)
- `attachments/attachment-01-front.jpg`
- `attachments/attachment-01-back.jpg`
- `letters.json`

**Avvikelse**

Innerkuvertet har två separata registrerade bilder och två transkriptioner i JSON. Markdown innehåller båda sidornas information under samma bilagerubrik.

Tolken skapar endast ett bilageobjekt och kopplar det till baksidan.

| Kontroll | JSON | Markdown-tolkning |
|---|---:|---:|
| Totalt antal bildobjekt | 5 | 4 |
| Innerkuvertets bildobjekt | 2 | 1 |

**Risk vid import:** Hög. Innerkuvertets framsida kan försvinna ur visningen och båda sidornas innehåll sammanföras felaktigt.

**Rekommenderad åtgärd:** Bevara innerkuvertet som två separata bildobjekt med individuella transkriptioner. Kontrollera även den gemensamma beskrivningen så att den inte försvinner.

---

## K5. Vykort 1975-07-01

**Berörda filer**

- [postcard.md](letters/1975/1975-07-01/postcard.md)
- `postcard-back2.jpg`
- `letters.json`

**Avvikelse**

JSON innehåller tre bildobjekt. Markdown-tolkningen producerar två.

Den andra fotograferingen av vykortets baksida är inte uttryckligen representerad som ett eget bildobjekt i Markdown.

Äldre YAML-metadata och rubriknivåer medför dessutom att:

- Framsidans transkription inte återskapas.
- Baksidans transkription inte återskapas.
- Adresserna inte sammanförs på samma sätt.
- Sammanfattningen inte hamnar i sitt ordinarie fält.
- Arkivanteckningen har en utförligare formulering i Markdown än vad som återges i JSON:s separata beskrivning.

**Risk vid import:** Hög. En bild och flera separata innehållsfält kan försvinna.

**Rekommenderad åtgärd:** Bevara båda baksidesbilderna, båda adresserna, omdirigeringsinformationen och hela arkivanteckningen vid en framtida strukturändring.

---

## K6. Vykort 1977-06-17

**Berörda filer**

- [postcard.md](letters/1977/1977-06-17/postcard.md)
- `postcard-front.jpg`
- `letters.json`

**Avvikelse**

JSON innehåller framsidans transkription:

> HÄLSNING FRÅN NORRKÖPING

Markdown innehåller motsvarande ord i ett analysavsnitt med normal meningsskrift. Det finns ingen separat, ordagrant återgiven framsidestranskription eller motsvarande framsidesbeskrivning som tolken kan använda.

Baksidans brevtext finns bevarad.

**Risk vid import:** Hög för framsidans text och beskrivning.

**Rekommenderad åtgärd:** Granska originalbilden och komplettera senare Markdown med en separat framsidestranskription och beskrivning. Behåll analysavsnittet oförändrat.

---

## K7. Vykort 1978-unknown-01

**Berörda filer**

- [postcard.md](letters/1978/1978-unknown-01/postcard.md)
- `envelope-front.jpg`
- `envelope-back.jpg`
- `letters.json`

**Avvikelse**

Den befintliga arkivposten använder bildnamnen `envelope-front.jpg` och `envelope-back.jpg`.

Tolken förväntar sig `postcard-front.jpg` och `postcard-back.jpg`, vilka inte finns.

Baksidans transkription på 437 tecken hamnar dessutom inte i transkriptionsfältet vid ny tolkning. Beskrivning och transkription blandas samman.

Arkivdatumet är osäkert och metadata följer äldre konventioner.

**Risk vid import:** Hög. Importen riskerar att stoppas av bildreferenserna. Om dessa åtgärdas isolerat kvarstår risken att transkriptionen placeras fel.

**Rekommenderad åtgärd:** Bevara nuvarande ID och datumosäkerhet. Säkerställ separata transkriptions- och beskrivningsfält samt uttryckliga bildkopplingar.

---

# 5. VIKTIGA avvikelser i transkriptioner och beskrivningar

Samtliga nedanstående jämförelser gäller respektive `letter.md` eller `postcard.md` mot `letters.json`.

## 5.1 Brev

| Arkivpost och källfil | Konkret avvikelse | Rekommenderad åtgärd och importrisk |
|---|---|---|
| [1974-02-12](letters/1974/1974-02-12/letter.md) | Kuvertets adress, poststämpel, rubriker och frimärksbeskrivning får annan ordning och fältindelning. | Separera kuverttext och beskrivning före import. Risk att beskrivningen försvinner som eget fält. |
| [1974-03-05](letters/1974/1974-03-05/letter.md) | Kuverttexter blandas med beskrivningar. Teckningsbeskrivningen på sida 1 förs in i transkriptionen. Rubriken `Historia` på sida 2 återges annorlunda. | Återskapa separata fält och kontrollera rubrikens betydelse. Risk för ändrad textrepresentation. |
| [1974-09-17](letters/1974/1974-09-17/letter.md) | Kuvertets beskrivningar sammanförs med texten. Illustrationsbeskrivningar får listmarkeringar i den nya tolkningen. | Bevara etablerad uppdelning mellan text och illustrationer. Risk för ändrad presentation. |
| [1976-05-05](letters/1976/1976-05-05/letter.md) | Markdown innehåller överstrykningsmarkeringar `~~` som saknas i JSON-texten. | Kontrollera överstrykningarnas avsedda representation. De kan synas som rå Markdown eller förlora sin betydelse. |
| [1980-01-22](letters/1980/1980-01-22/letter.md) | Fetstil, citatmarkeringar och överstrykningsmarkeringar ger avvikande transkriptioner. | Bevara versrader och redaktionella markeringar medvetet. Risk för felaktig teckenåtergivning. |

För 1976-05-05 och 1980-01-22 överensstämmer samtliga granskade textfält efter att de identifierade Markdown-markeringarna och blankstegsskillnaderna räknats bort.

Jag har därför inte klassificerat dem som förlorad löptext.

## 5.2 Vykort

| Arkivpost och källfil | Konkret avvikelse | Rekommenderad åtgärd och importrisk |
|---|---|---|
| [1976-07-15](letters/1976/1976-07-15/postcard.md) | Baksidans 540 tecken återskapas inte som transkription. Adressen ligger under `Fakta`. Beskrivningarna återskapas inte separat. | Sammanför brevtext och adress enligt granskad ordning. Hög risk för tomma visningsfält. |
| [1976-10-20](letters/1976/1976-10-20/postcard.md) | Framsidans tryckta text finns i beskrivningen men får inget separat transkriptionsfält. | Bevara båda fälten. Risk att tryckt text blir svårare att identifiera och söka. |
| [1977-02-06](letters/1977/1977-02-06/postcard.md) | Framsidans 22 och baksidans 505 tecken återskapas inte i respektive transkriptionsfält. Sammanfattningen hamnar fel. | Strukturera framsida, baksida, adress och sammanfattning separat. Hög importrisk. |
| [1977-04-09](letters/1977/1977-04-09/postcard.md) | Signaturen `Wärnulf -80` finns i beskrivningen men återskapas inte som framsidestranskription. | Behåll signaturen separat. Kontrollera originalbilden vid senare granskning. |
| [1977-05-24](letters/1977/1977-05-24/postcard.md) | Båda sidornas faktiska text ligger i `description`. Transkriptionsfälten är tomma i både nuvarande JSON och parserresultatet. | Bedöm senare om texten bör flyttas till transkriptionsfält. Risk att textbaserade funktioner förbiser innehållet. |
| [1977-12-21](letters/1977/1977-12-21/postcard.md) | Baksidans 531 tecken återfinns i källan men hamnar inte i transkriptionsfältet. Framsidans beskrivning har en mindre ordskillnad, bland annat `syns`. | Kontrollera beskrivningen mot original och behåll hela baksidestexten. |
| [1978-02-28](letters/1978/1978-02-28/postcard.md) | Den egenritade bildsidans 214 tecken ligger under `Sida 2` och återges inte i framsidans transkriptionsfält. | Explicit koppling mellan fysisk sida och transkription. Risk att bildsidans text försvinner ur visningen. |
| [1978-04-10](letters/1978/1978-04-10/postcard.md) | Framsidans text `VARBERG`, adressen och motivbeskrivningen får avvikande fältindelning. Baksidans citerade text innehåller Markdown-markeringar. | Bevara adress, bildtext och citatrader separat. Risk för bortfall av adressen ur transkriptionen. |
| [1978-07-05](letters/1978/1978-07-05/postcard.md) | Framsidans 18 och baksidans 447 tecken återskapas inte som transkriptionsfält. Beskrivningar av bland annat teckningar återges annorlunda. | Säkerställ båda sidorna och teckningsbeskrivningarna före import. |

De bakomliggande texterna återfinns i huvudsak i Markdown, ibland under andra avsnitt. Därför skiljer jag dessa fall från bekräftat saknat källmaterial.

## 5.3 Skillnader enbart i radbrytningar och blanksteg

| Arkivpost | Berörda delar | Bedömning |
|---|---|---|
| [1976-05-xx](letters/1976/1976-05-xx/letter.md) | Kuvertets båda sidor och två brevsidor | Samma textinnehåll och radantal. Blanksteg och radslutsrepresentation skiljer sig. |
| [1978-08-24](letters/1978/1978-08-24/letter.md) | Kuvert, fem brevsidor och två bilagebeskrivningar | Samma textinnehåll och radantal. Blankstegsskillnader. |
| [1978-unknown-01](letters/1978/1978-unknown-01/postcard.md) | Framsidans beskrivning och flera analysavsnitt | Blankstegsskillnader utöver de separata strukturproblemen. |

**Rekommendation:** Normalisera inte dessa texter automatiskt. I synnerhet 1976-05-xx har en rumslig textuppställning där blankstegen kan bära information.

---

# 6. Metadata och åldersuppgifter

## 6.1 Urbans ålder

Kontrollen har utgått från födelsedatum **1962-11-13** och behandlat Urban som avsändare där det är relevant. Ulfs ålder har inte räknats ut med Urbans födelsedatum.

46 brev och vykort har Urban registrerad som avsändare. Av dessa har 43 ett fullständigt kalenderdatum.

### VIKTIG – 1977-06-10

**Berörda filer**

- [letter.md](letters/1977/1977-06-10/letter.md)
- `letters.json`

| Uppgift | Värde |
|---|---|
| Födelsedatum | 1962-11-13 |
| Skrivstart | 1977-06-06 |
| Poststämpeldatum | 1977-06-10 |
| Registrerad ålder | 15 år |
| Korrekt ålder | **14 år** |

Urban fyllde 15 först den 13 november 1977.

Felet finns i båda källorna och skulle därför inte upptäckas genom enbart en jämförelse mellan JSON och Markdown.

**Rekommenderad åtgärd:** Rätta åldern i en separat, avgränsad ändring och komplettera med ett test av födelsedatumsberäkningen.

### OBSERVATION – 1976-11-14

[letter.md](letters/1976/1976-11-14/letter.md) anger uttryckligen att Urban är 13 år vid brevets början och fyller 14 under brevets tillkomst.

| Datum | Ålder |
|---|---:|
| 1976-11-11, brevets början | 13 |
| 1976-11-13, födelsedagen | 14 |
| 1976-11-14, trolig poststämpel | 14 |

JSON anger 13 år.

Detta är ett dokumenterat specialfall. Poststämpeln är dessutom osäkert avläst.

**Rekommendation:** Behåll den historiska förklaringen. Om åldersfältet senare ska följa poststämpeldatum konsekvent behöver detta brev ett uttryckligt ställningstagande.

### Osäkra datum

| Arkivpost | Registrerad ålder | Bedömning |
|---|---:|---|
| 1976-05-xx | 13 | Korrekt oavsett dag i maj |
| 1976-09-xx | 13 | Korrekt oavsett dag i september |
| 1978-unknown-01 | Saknas | Rimligt med hänsyn till datumosäkerheten |

För den sistnämnda posten kan Urban ha varit 15 eller 16 år beroende på datum.

### Särskilt kontrollerade moderniseringar

| Brev | Registrerad ålder | Resultat |
|---|---:|---|
| 1978-01-09 | 15 | Korrekt |
| 1978-04-17 | 15 | Korrekt |
| 1978-06-12 | 15 | Korrekt |

## 6.2 Källor där befintlig tolkning inte producerar något arkiv-ID

**12 arkivposter.**

Detta beror huvudsakligen på äldre metadataformat, fetmarkerade fältnamn, YAML eller avsaknad av de moderna metadatafälten.

| Arkivpost | Källfil | Orsak |
|---|---|---|
| 1974-03-05 | `letter.md` | Fetmarkerade metadatafält |
| 1974-08-23 | `letter.md` | Äldre rubrik- och metadataformat |
| 1975-07-01 | `postcard.md` | YAML-metadata |
| 1976-05-05 | `letter.md` | Saknar modern separat metadata |
| 1976-07-15 | `postcard.md` | Datumintervall och `Fakta` |
| 1976-10-20 | `postcard.md` | Fetmarkerade metadatafält |
| 1976-10-29 | `letter.md` | Historisk fritextdatering |
| 1977-02-06 | `postcard.md` | YAML-metadata |
| 1977-12-21 | `postcard.md` | Äldre metadataformat |
| 1978-04-10 | `postcard.md` | Äldre metadataformat |
| 1978-07-05 | `postcard.md` | Äldre metadataformat |
| 1978-unknown-01 | `postcard.md` | Osäkert datum och äldre metadataformat |

**Risk vid import:** Den befintliga importern kontrollerar att ett ID finns och skulle normalt avbryta. Vid manuell korrigering av enbart datumfältet kan andra avvikelser fortfarande återstå.

**Rekommendation:** Modernisera metadata samtidigt med en fullständig jämförelse av innehållet i respektive post.

## 6.3 Källor där befintlig tolkning producerar ett annat ID

**Fyra arkivposter.**

| Arkivpost | Tolkat ID | Åtgärd och risk |
|---|---|---|
| [1976-05-xx](letters/1976/1976-05-xx/letter.md) | `1976-05` | Behåll nuvarande osäkra arkiv-ID. Risk för ändrade länkar. |
| [1977-03-29](letters/1977/1977-03-29/letter.md) | `1977-03-12` | Brevet är skrivet vid flera tillfällen. Behåll skillnaden mellan skrivstart och sista dokumenterade skrivdag. |
| [1978-08-26](letters/1978/1978-08-26/postcard.md) | `1978-08-26 (tolkat från svårläst poststämpel)` | Separera normaliserat datum från förklarande osäkerhet. Risk för ogiltigt eller ändrat ID. |
| [1978-12-xx](letters/1978/1978-12-xx/postcard.md) | `1978-12-01` | Behåll månadens osäkerhet i arkiv-ID och den kända skrivdagen separat. |

## 6.4 Övriga metadataavvikelser

Följande poster har ytterligare skillnader i metadata mellan registrerad JSON och källans nuvarande tolkning.

| Arkivpost | Avvikelse |
|---|---|
| 1974-02-12 | Fullständiga namn, poststämpel och orter i Markdown. Skrivtyp finns i JSON. |
| 1974-02-19 | Motsvarande skillnad i namn, orter, poststämpel och skrivtyp. |
| 1974-09-17 | Förnamn i JSON, fullständiga namn i Markdown. |
| 1975-05-29 | Namn, poststämpel, orter och skrivtyp. |
| 1975-08-13 | Namn, poststämpel, orter och skrivtypen `mixed`. |
| 1976-11-14 | Skrivstart och formuleringen av osäker poststämpel. |
| 1977-04-09 | Poststämpel och skrivtyp. |
| 1977-06-17 | Skrivtypen `handwritten` återbildas inte. |
| 1977-09-07 | Namn, poststämpel och orter. |
| 1978-02-28 | Skrivtypen `handwritten` återbildas inte. |
| 1978-09-25 | Namn, okänd poststämpel, orter och skrivtypen `mixed`. |
| 1978-09-29 | Skrivtypen `typewritten` återbildas inte. |
| 1980-01-22 | Namn, okänd poststämpel, orter och skrivtyp. |
| 1982-08-06 | Avsändarnamn, mottagarnamn, poststämpel och orter. |

Berörda filer är respektive Markdown-källa och `letters.json`.

**Risk vid import:** Befintliga skrivtyper kan försvinna. Namn och orter kan ändras även om det enbart är transkriptionen som var tänkt att uppdateras.

**Rekommenderad åtgärd:** Bevara befintliga sakuppgifter och modernisera namnformat och datumfält kontrollerat.

### Skrivtyp saknas i nuvarande JSON

Följande 15 brev och vykort saknar särskild registrerad `writingType`.

| | | |
|---|---|---|
| 1976-04-20 | 1976-08-18 | 1977-03-29 |
| 1977-05-24 | 1977-09-07 | 1978-07-25 |
| 1978-08-24 | 1978-12-xx | 1978-unknown-01 |
| 1979-01-27 | 1979-04-30 | 1980-03-11 |
| 1980-10-19 | 1980-12-29 | 1982-08-06 |

Detta är en **observation om metadatakomplettering**. Avsaknad av skrivtyp innebär inte i sig informationsförlust.

---

# 7. Arkivfynd

Samtliga sju Arkivfynd har granskats med den befintliga separata artefakttolkningen.

| Arkivfynd | Resultat |
|---|---|
| `1974-after-eurovision-abba` | Överensstämmer |
| `1974-unknown-cycle-path-map` | Avvikande sorteringsdatum och arkivår |
| `1976-unknown-canned-heat-puzzle` | Överensstämmer |
| `1977-skyltsöndag-farmor-hälsning` | Avvikande sorteringsdatum |
| `1977-unknown-intelligenstest` | Överensstämmer |
| `1978-08-16-korsordsfacit` | Överensstämmer |
| `197x-agfamatic-kamera` | Överensstämmer |

Samtliga bildobjekt och granskade innehållsfält för Arkivfynden överensstämmer.

## VIKTIG – Karta över cykelstigar

**Berörd källa:** [artifact.md](archive-finds/1974-unknown-cycle-path-map/artifact.md)

| Fält | JSON | Befintlig tolkning |
|---|---|---|
| Datumtext | Tidigt 1970-tal | Tidigt 1970-tal |
| `sortDate` | 1974-12-31 | 1970 |
| `archiveYear` | 1974 | 1970 |
| Upphovsman | Okänd | Okänd |

**Risk:** Arkivfyndet kan byta år och placering vid import trots att den historiska datumtexten inte ändras.

**Rekommendation:** Fastställ om år 1974 är ett medvetet arkivval och bevara i så fall sorteringen uttryckligen. Datumtexten ska förbli osäker.

## OBSERVATION – Hälsning från farmor

**Berörd källa:** [artifact.md](archive-finds/1977-skyltsöndag-farmor-hälsning/artifact.md)

| Fält | JSON | Befintlig tolkning |
|---|---|---|
| Datumtext | Skyltsöndagen 1977 | Skyltsöndagen 1977 |
| `sortDate` | 1977-12-31 | 1977 |
| Upphovsman | Farmor | Farmor |

**Risk:** Placeringen inom året kan förändras.

**Rekommendation:** Bevara avsiktlig sorteringsordning separat från den historiska datumtexten.

Upphovsmannauppgifterna för Arkivfynden uppvisar inga identifierade innehållskonflikter.

---

# 8. Bilder och bilagor

## 8.1 Bildinventering

| Kontroll | Resultat |
|---|---:|
| Bildfiler i `letters/` och `archive-finds/` | 430 |
| Unika registrerade bilder inklusive särskilda programreferenser | 409 |
| Registrerade bildobjekt i `items` | 400 |
| Refererade optimerade WebP-bilder | 44 |
| Bevarade original bakom optimerade bilder | 18 |
| Saknade registrerade bildfiler | 0 |
| Brutna uttryckliga Markdown-bildlänkar | 0 |
| Dubblerade registrerade bildinnehåll enligt SHA-256 | 0 |
| Orefererade bildfiler efter kända undantag | 3 |

Samtliga 236 registrerade brevsidor har konsekutiv sidnumrering i respektive arkivpost.

Inga avvikelser mellan registrerad sidnumrering och numrerade bildfilnamn identifierades i kontrollen.

## 8.2 Optimerade visningsbilder

| Brev | WebP-bilder | Kontroll |
|---|---:|---|
| 1976-12-30 | 32 | Samtliga finns och manifestet stämmer |
| 1977-11-03 | 8 | Samtliga finns |
| 1978-01-09 | 1 | Finns |
| 1978-04-17 | 1 | Finns |
| 1978-06-12 | 2 | Båda finns |
| **Totalt** | **44** | **Godkänt** |

Avsaknad av optimerade bilder i övriga brev har inte klassificerats som ett fel.

### Särskild kontroll av 1976-12-30

[Manifestet](letters/1976/1976-12-30/derived/manifest.json) har jämförts med de faktiska filerna och JSON-objekten.

- Sex originalfotografier kontrollerade med SHA-256.
- 32 optimerade bilder kontrollerade med SHA-256.
- Samtliga 32 sidkopplingar verifierade.
- Transkriptionernas och beskrivningarnas kontrollsummor verifierade.

**Inga avvikelser identifierades.**

### Särskild kontroll av 1979-01-27

Samtliga 44 bilder har kontrollerats mot det tidigare sparade [SHA-256-manifestet](source-backups/1979-03-15-image-sha256.json).

**44 av 44 överensstämmer.**

## 8.3 Bildkopplingar som avviker vid framtida import

| Arkivpost | Nuvarande koppling | Risk vid ny tolkning |
|---|---|---|
| 1971-01-31 | `envelopet-front.jpg` | Tolken söker `envelope-front.jpg`, som inte finns. |
| 1974-08-23 | Åtta bilder | Endast tre bilagor identifieras. |
| 1975-07-01 | Tre bilder | Den andra baksidesbilden utelämnas. |
| 1976-10-29 | Sju bilder | Endast fem brevsidor identifieras. |
| 1977-09-07 | Fem bilder | Innerkuvertets framsida utelämnas. |
| 1978-09-29 | Sju bilder | Sida 2 och tre bilagor utelämnas. |
| 1978-unknown-01 | Två befintliga kuvertbilder | Tolken söker två andra filnamn som inte finns. |

### Särskilt om 1971-01-31

[letter.md](letters/1971/1971-01-31/letter.md) och `letters.json` omfattar samma textmaterial.

Den befintliga bildfilen har ett avvikande filnamn med ett extra `t`.

Det finns ingen bruten bild i nuvarande LetterArchive. Problemet uppstår när importern försöker återskapa kopplingen.

**Rekommendation:** Dokumentera eller rätta senare filkopplingen i en separat åtgärd. Ingen bild bör tas bort.

## 8.4 Kompletterande arkivbilder

Följande kompletterande bildkopplingar har identifierats och samtliga refererade filer finns.

| Arkivpost | Kompletterande bild |
|---|---|
| 1972-12-10 | Kassaskåpet |
| 1974-08-23 | Agfamatic-kameran |
| 1974-09-17 | Urban och Frasse |
| 1975-08-13 | Ulf i Urbans rum |
| 1976-08-27 | Urbans tävlingscykel |
| 1976-11-14 | Telefunken-klockradion |
| 1977-06-30 | Klassfotot |
| 1977-11-03 | Mamms cyklar på rullar |
| 1977-11-03 | Katamaranen Jeanette |

**Observation:** De sex äldre kompletterande bildkopplingarna är beroende av särskild applikationskod. De tre senare är registrerade genom `archivePhoto` respektive `archivePhotos`.

**Risk:** En framtida förenkling av applikationen kan tappa de äldre fotografierna om specialhanteringen avlägsnas utan motsvarande datamigrering.

**Rekommendation:** Migrera successivt äldre kompletterande fotografier till den etablerade metadatarepresentationen när respektive brev ändå bearbetas.

## 8.5 Orefererade bildfiler

Tre bildfiler återstår efter att hänsyn tagits till registrerade bilder, applikationsreferenser och original bakom optimerade bilder.

Samtliga ligger i mappen [1972-12-10](letters/1972/1972-12-10/).

| Fil | Bedömning |
|---|---|
| `1972-reader-problem.png.PNG` | Förefaller vara dokumentation av ett tidigare visningsproblem. |
| `envelope-back-old.jpg` | Äldre kuvertbild. |
| `envelope-front-old.jpg` | Äldre kuvertbild. |

**Klassificering:** OBSERVATION.

Filerna ska inte automatiskt betraktas som överflödiga. Det kan finnas ett dokumentations- eller bevarandevärde.

## 8.6 Bilder med tomma transkriptions- och beskrivningsfält

| Arkivpost | Bildobjekt | Bedömning |
|---|---|---|
| 1975-07-22 | Kuvertets baksida | Motsvarande Markdown-avsnitt är också tomt. Kontrollera vid behov mot bilden. |
| 1978-09-29 | Sida 2 | Gemensam transkription finns under sida 1. Dokumenterat undantag. |
| 1978-09-29 | Bilaga 1–3 | Bilderna finns men separata beskrivningar och transkriptioner saknas. Kräver visuell bedömning. |

Att dessa fält är tomma bevisar inte att historisk text har gått förlorad.

---

# 9. Analysavsnitt

Granskningen omfattade bland annat:

- Sammanfattning
- Iakttagelser
- Personer
- Personer och uttryck
- Platser
- Djur
- Kommentar
- Tidsdokument
- Reflektion
- Humor och berättarteknik
- Arkivanteckningar

Ingen språklig eller historisk kvalitetsbedömning har gjorts.

## 9.1 Resultat

Jag har inte identifierat något generellt bortfall av befintliga ordinarie analysavsnitt.

De befintliga analysavsnitt som ligger i JSON:s `sections` har motsvarande innehåll i den nuvarande Markdown-tolkningen efter hänsyn till blanksteg och etablerad Markdown-formatering.

Det finns dock följande avvikelser.

| Arkivpost | Berört avsnitt | Avvikelse | Risk |
|---|---|---|---|
| 1975-07-01 | Sammanfattning | Finns i Markdown men återskapas inte i sammanfattningsfältet. | Försvinner från ordinarie sammanfattningsvisning. |
| 1975-07-01 | Arkivanteckning | Utförligare separat resonemang i Markdown. JSON har delvis motsvarande information i beskrivningen. | Delar av anteckningen kan förbises. |
| 1976-10-29 | Sammanfattning | Återskapas inte i ordinarie sammanfattningsfält på grund av felaktig tolkning. | Sammanblandning med transkriptionen. |
| 1977-02-06 | Sammanfattning | Äldre rubriknivå medför tomt sammanfattningsfält. | Försvinner från ordinarie sammanfattningsvisning. |
| 1977-12-21 | Sammanfattning | Markdown-formatering skiljer sig. | Låg. |
| 1978-07-05 | Sammanfattning | Markdown-formatering skiljer sig. | Låg. |
| 1978-unknown-01 | Sammanfattning och övriga analyser | Blanksteg och radslut skiljer sig. | Låg. |
| 1976-05-xx | Iakttagelser, Personer och Platser | Blanksteg och radslut skiljer sig. | Låg. |
| 1978-08-24 | Personer, Iakttagelser och Platser | Blanksteg och radslut skiljer sig. | Låg. |

## 9.2 Strukturella skillnader i `sections`

Följande åtta brev har identiska bildobjekt och överensstämmande granskade metadata, men den nuvarande Markdown-tolkningen producerar ytterligare strukturella avsnitt.

- 1976-08-07
- 1976-08-27
- 1976-09-xx
- 1976-12-27
- 1976-12-30
- 1977-01-18
- 1977-03-02
- 1977-04-03

Det gäller exempelvis `Kuvert`, `Brev`, `Bilagor` och `Sammanfattning` som äldre JSON-poster inte alltid lagrar ytterligare en gång i `sections`.

Applikationen filtrerar normalt dessa strukturella avsnitt.

**Klassificering:** OBSERVATION.

**Rekommendation:** Undvik att betrakta en sådan objektstrukturskillnad som bevis för innehållsförlust. Kontrollera i första hand den verkliga texten och dess placering.

---

# 10. Arkivstruktur

| Kontroll | Resultat |
|---|---:|
| Arkivposter utan Markdown-källa | 0 |
| Markdown-källor utan arkivpost | 0 |
| Dubblerade identifierare | 0 |
| Dubblerade registrerade datumvärden | 0 |
| Källfiler som utlöser undantag under läsande tolkning | 0 |
| Källfiler utan tolkat arkiv-ID | 12 |
| Källfiler med förändrat tolkat ID | 4 |

Det är viktigt att skilja mellan att tolken lyckas läsa en fil och att den lyckas återskapa hela arkivposten korrekt. Samtliga 66 källor gick att läsa, men flera gav ofullständiga resultat.

## Dokumenterade undantag

### 1976-09-xx

Arkiv-ID är `1976-09-xx`, medan den fysiska mappen heter:

`letters/1976/1976-09-05/`

Detta är uttryckligen dokumenterat i [README.md](README.md#L81).

Den 5 september är inte ett verifierat poststämpeldatum.

**Bedömning:** Etablerat undantag. Ingen rättning rekommenderas enbart på grund av mappnamnet.

### 1977-06-30

Brevet började skrivas 1977-04-04 och har 1977-06-30 som sista dokumenterade skrivdag.

Källan dokumenterar att kuvertets tillhörighet är osäker, att poststämpeln inte säkert kan dateras och att kuvertets baksida saknas.

**Bedömning:** Dokumenterad historisk begränsning. Ingen saknad digital bildreferens.

### 1979-01-27

Den tidigare mappen med datumet 1979-03-15 har hanterats i en dokumenterad omstrukturering.

Den äldre Markdown-källan finns kvar i `source-backups`, och de 44 originalbildernas kontrollsummor stämmer.

**Bedömning:** Tidigare strukturproblem åtgärdat.

---

# 11. Tidigare dokumenterade avvikelser

Jag har jämfört den aktuella arbetskopian med [docs/continuous-reader-audit.md](docs/continuous-reader-audit.md), README och kompletterande förberedelseanteckningar.

Den äldre granskningen omfattade 38 brev och 162 registrerade brevsidor. Arkivet innehåller nu 43 brev och 236 registrerade brevsidor. Äldre totalsiffror ska därför betraktas som historiska.

## 11.1 Åtgärdade avvikelser

| Arkivpost | Tidigare problem | Aktuell status |
|---|---|---|
| 1976-12-30 | 26 lösa småark representerades genom sex dokumentationsbilder och huvudtext i ett separat avsnitt. | Åtgärdat genom 32 individuella visningsbilder, transkriptioner och verifierat manifest. |
| 1977-04-04 | Dubblerad rubrik `Sida 8`. | Åtgärdat i nuvarande 1977-06-30. Rubriken förekommer en gång. |
| 1978-04-17 | Brevtranskriptionen saknades i Markdown. | **Fullständigt åtgärdat och verifierat.** |
| 1979-03-15 | Tidigare duplicerad mapp och källstruktur. | Hanterat under 1979-01-27 med bevarad säkerhetskopia och bildmanifest. |

## 11.2 Kvarstående eller manuellt bedömningskrävande avvikelser

| Arkivpost | Aktuellt förhållande | Bedömning |
|---|---|---|
| 1974-02-12 | Fysiska svarsluckor och rumslig text. | Fortsatt beroende av originalbilden. |
| 1974-08-23 | Osäker koppling mellan brevets datum och kuvertets poststämpel. | Manuell bedömning. |
| 1975-08-13 | Maskinskriven fragmenterad text. | Bevara uppställningen vid modernisering. |
| 1976-04-20 | Flikar, småark och poängmatris. | Moderniserat men fortsatt särskilt bevarandevärde. |
| 1976-05-05 | Betygstabell med kolumner. | Manuell kontroll före modernisering. |
| 1976-05-xx | Rumslig teckenuppställning. | Moderniserat. Blanksteg behöver fortsatt skyddas. |
| 1976-10-29 | Grafisk text och kombinerat vykort/kuvert. | Kritiskt tolkningsproblem kvarstår. |
| 1977-09-07 | Innerkuvert med två bildsidor. | Kritiskt kopplingsproblem kvarstår. |
| 1977-11-03 | Första delen och slutet av det historiska brevet saknas. | Dokumenterad fysisk ofullständighet. |
| 1978-08-24 | Labyrint över flera materialdelar. | Kräver fortsatt separat bilagehantering. |
| 1978-09-25 | Avslutande separat meddelandelapp. | Bevara egen sididentitet. |
| 1979-04-30 | Anteckningsblockets sidmaterial finns även i ett omfattande separat avsnitt. | Kvarstår. Kräver manuell bedömning. |

## 11.3 Särskilt om 1979-04-30

**Berörda filer**

- [letter.md](letters/1979/1979-04-30/letter.md)
- `letters.json`

Den befintliga tolkningen överensstämmer med JSON för bildobjekten.

Samtidigt innehåller `Anteckningsblock` ett separat avsnitt på **27 594 tecken**.

Samtliga 18 individuella sidtranskriptioner återfinns även i detta avsnitt efter förenklad formateringsjämförelse.

Arkivposten omfattar totalt 22 bildobjekt:

- Två kuvertsidor.
- Anteckningsblockets fram- och baksida.
- 18 brevsidor.

Bildmaterialet omfattar ungefär 80,7 MB.

**Klassificering:** VIKTIG.

**Risk vid modernisering:** Dubblerad textvisning, förlust av information som endast finns i det övergripande avsnittet eller felaktig placering av omslag och teckningar.

**Rekommendation:** Behandla detta som ett eget moderniseringsprojekt. Kartlägg först vilket innehåll som är unikt för anteckningsblocksavsnittet och vilket som redan finns på de individuella sidorna.

---

# 12. Särskild verifiering av 1978-04-17

Den tidigare saknade transkriptionen har kontrollerats på nytt med aktuell lokal arbetskopia.

| Kontroll | Resultat |
|---|---|
| Brevtranskription finns i Markdown | ✅ |
| Brevtranskription finns i JSON | ✅ |
| Antal tecken | 1 881 |
| Antal rader | 44 |
| Exakt strängjämförelse efter Markdown-tolkning | ✅ Identisk |
| Separat brevsidesbeskrivning | ✅ Identisk |
| Kuvertets framsida | ✅ Identisk |
| Kuvertets baksida | ✅ Identisk |
| Bildkopplingar | ✅ Korrekta |
| Analysavsnitt | ✅ Överensstämmer |
| Fullständig JSON-objektjämförelse | ✅ Identisk |
| Continuous Reader | ✅ Aktiverad |

**Den tidigare avvikelsen är åtgärdad. Ingen ytterligare återställning behövs.**

Jag kontrollerade även den senaste moderniseringen av **1978-06-12**. Hela det objekt som nu produceras av Markdown-tolkningen överensstämmer med den registrerade JSON-posten.

---

# 13. Begränsningar i kontrollen

Kontrollen är fullständig avseende inventerade arkivposter, registrerade källfiler och de maskinellt kontrollerade referenserna. Följande begränsningar kvarstår.

- Ingen fullständig visuell korrekturläsning av samtliga originalbilder har genomförts.
- Jag har inte kunnat fastställa vilken källa som är historiskt korrekt vid samtliga stavnings- och beskrivningsskillnader.
- Innehåll som saknas i både Markdown och JSON kan inte alltid identifieras utan jämförelse med originalfotografiet.
- Samtliga bildreferenser har kontrollerats mot filsystemet. Bildfilerna har inte genomgått en fullständig avkodnings- eller visuell kvalitetskontroll.
- En korrekt filkoppling och konsekutiv sidnumrering bevisar inte ensamt att varje fysisk sida fotograferats eller placerats rätt.
- Jag har inte startat webbläsartester som skapar tillfälliga profiler, skärmbilder eller andra filer. Visningsmodellens aktivering och specialhantering har kontrollerats statiskt i programkoden.
- Ingen faktisk import har genomförts. Importproblemen har identifierats genom befintlig läsande Markdown-tolkning och jämförelser i minnet.
- För äldre fritextformaterade avsnitt har vissa jämförelser krävt förenklad hantering av Markdown-markeringar, rubriker och blanksteg. Sådana jämförelser är inte likvärdiga med exakt strängidentitet.

Resultatet ska därför användas som ett underlag för dataintegritet och prioritering av fortsatt granskning. Det utgör ingen garanti för att varje enskilt historiskt tecken är korrekt transkriberat.

---

# 14. Verifiering av skrivskydd

## Git-status före kontrollen

```text
## main...origin/main
```

## Git-status efter kontrollen

```text
## main...origin/main
```

### Kontrollsumma för arbetskopian

Jag beräknade en sammanlagd SHA-256-kontrollsumma över samtliga 825 filer i arbetskopian utanför `.git`, både före och efter granskningen.

**Före**

```text
77471e15fd91f5f6e7abab93c58f853d60b32325301a7bf8c11b18b0a36f67c7
```

**Efter**

```text
77471e15fd91f5f6e7abab93c58f853d60b32325301a7bf8c11b18b0a36f67c7
```

**Kontrollsummorna är identiska.**

| Begränsning | Resultat |
|---|---|
| Inga filer ändrade | ✅ |
| Inga rapportfiler skapade | ✅ |
| Ingen import | ✅ |
| Ingen modernisering | ✅ |
| Inga bilder genererade | ✅ |
| `letters.json` oförändrad | ✅ |
| Markdown-filer oförändrade | ✅ |
| Applikationskod oförändrad | ✅ |
| Ingen commit | ✅ |
| Ingen push | ✅ |

---

# 15. Prioriterad rekommendation för fortsatt arbete

## Prioritet 1 – Skydda arkivet mot framtida informationsförlust

Jag rekommenderar att en permanent skrivskyddad integritetskontroll införs innan fler omfattande importer görs.

Den bör jämföra den befintliga arkivposten med det planerade importresultatet och särskilt uppmärksamma:

- Försvunna transkriptioner och beskrivningar.
- Minskning av antalet bilder, sidor eller bilagor.
- Ändrade arkiv-ID.
- Försvunna analysavsnitt.
- Förändrade metadata och skrivtyper.
- Förlorade avsiktliga blanksteg eller radbrytningar.
- Förändrade kompletterande arkivbilder.
- Felaktig ålder beräknad från födelsedatum.

Detta skulle minska en stor del av de risker som denna granskning har identifierat.

## Prioritet 2 – Åtgärda den bekräftade åldersavvikelsen

Börja med **1977-06-10**, där Urban ska vara 14 år.

Det är en tydligt avgränsad och verifierbar rättelse.

## Prioritet 3 – Säkra de sju kritiska arkivposterna

Jag rekommenderar följande ordning.

| Ordning | Arkivpost | Huvuduppgift |
|---:|---|---|
| 1 | 1976-10-29 | Återställ korrekt tolkning av fem sidor och separata materialdelar |
| 2 | 1974-08-23 | Säkra samtliga åtta bildobjekt och bilagornas innehåll |
| 3 | 1978-09-29 | Säkra den gemensamma transkriptionen och alla bildkopplingar |
| 4 | 1977-09-07 | Bevara båda innerkuvertsidorna |
| 5 | 1975-07-01 | Bevara andra baksidesbilden och arkivanteckningen |
| 6 | 1977-06-17 | Återställ separat framsidestext och beskrivning |
| 7 | 1978-unknown-01 | Säkra bildnamn, datumosäkerhet och transkriptionsfält |

## Prioritet 4 – Fortsätt moderniseringen av återstående brev

De återstående tio breven kan därefter behandlas individuellt med samma försiktighetsprincip som användes för 1978-04-17 och 1978-06-12.

Jag skulle börja med de mindre strukturellt komplicerade posterna och spara 1979-04-30 till ett separat arbetsmoment.

## Prioritet 5 – Genomför en separat standardisering av vykort

Vykorten har den största koncentrationen av äldre, varierande Markdown-strukturer.

En gemensam modell för framsida, baksida, text, adresser, poststämplar, beskrivningar och eventuella alternativa fotografier skulle avsevärt minska risken för framtida informationsförlust.

---

## Slutbedömning

**LetterArchive har en stabil grund med god fysisk filintegritet.** Samtliga 66 arkivposter har källfiler, samtliga registrerade bilder finns och inga dubblerade identifierare har påträffats.

Det största återstående problemet är överensstämmelsen mellan äldre Markdown-format och dagens importer.

Jag bedömer att fortsatt individuell modernisering är möjlig med god säkerhet, förutsatt att varje arkivpost först genomgår en innehållsjämförelse och att avvikelser utreds före import.

**Jag avråder däremot från en generell massåterimport av hela arkivet i dess nuvarande skick.**

Arbetskopian är verifierat oförändrad.