const app = document.querySelector("#app");
const viewer = document.querySelector("#image-viewer");
const viewerContent = viewer.querySelector(".viewer-content");
const viewerClose = viewer.querySelector(".viewer-close");

const writingTypeLabels = {
  handwritten: "Handskrivet",
  typewritten: "Maskinskrivet",
  mixed: "Blandat"
};

const documentTypes = {
  letter: {
    label: "Brev",
    badge: "Letter",
    icon: "📄",
    openLabel: "Öppna brevet",
    previewItemTypes: ["envelope-front", "envelope-back", "page"]
  },
  artifact: {
    label: "Arkivfynd",
    badge: "Arkivfynd",
    icon: "📎",
    openLabel: "Öppna arkivfyndet",
    previewItemTypes: ["image"]
  },
  postcard: {
    label: "Vykort",
    badge: "Postcard",
    icon: "🖼️",
    openLabel: "Öppna vykortet",
    previewItemTypes: ["front", "back"]
  }
};

const primarySectionTitles = new Set([
  "letter",
  "brev",
  "vykort",
  "front",
  "framsida",
  "vykortets framsida",
  "back",
  "baksida",
  "vykortets baksida",
  "kuvert",
  "envelope",
  "envelope front",
  "envelope back",
  "attachments",
  "bilagor",
  "transcription",
  "transkribering",
  "transkription",
  "summary",
  "sammanfattning"
]);

// Only source material and document structure remain open by default. Every
// other top-level Markdown section is treated as editorial and collapsible, so
// future analytical headings require no rendering changes.
const openStructuralSectionTitles = new Set([
  "arkivnotis",
  "metadata",
  "grunduppgifter",
  "fakta",
  "datum",
  "date",
  "postmarked",
  "location",
  "envelope",
  "envelope front",
  "envelope back",
  "attachments",
  "bild",
  "bilder",
  "beskrivning",
  "description"
]);

let letters = [];
let activeLetter = null;
let activeImageIndex = 0;
let touchStartX = 0;
let lastFocusedElement = null;
let archiveScrollPosition = null;
// Reading experiment: keep this isolated until the prototype is reviewed.
const continuousReadingLetterIds = new Set(["1978-07-25", "1975-08-27", "1974-09-17", "1972-12-10", "1971-01-31", "1974-02-12", "1974-02-19", "1978-09-29", "1974-03-05", "1974-08-23", "1975-05-29", "1980-10-19", "1975-07-22", "1976-04-20", "1976-05-xx", "1976-08-07", "1976-08-27", "1977-03-29", "1976-09-xx", "1976-11-14", "1976-12-27", "1976-12-30", "1977-01-18"]);
continuousReadingLetterIds.add("1979-01-27");
continuousReadingLetterIds.add("1977-03-02");
continuousReadingLetterIds.add("1977-04-03");
const legacyLetterIds = new Map([
  ["1977-03-03", "1977-04-03"],
  ["1977-04-04", "1977-06-30"]
]);

function usesContinuousReader(letter) {
  return letter.readerLayout === "continuous" || continuousReadingLetterIds.has(letter.id);
}
const collapsedArchiveYears = new Set();

const swedishDate = new Intl.DateTimeFormat("sv-SE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC"
});

function formatDate(date) {
  const unknownDate = date.match(/^(\d{4})-unknown(?:-\d+)?$/);
  if (unknownDate) return `Troligen ${unknownDate[1]}`;
  const unknownDay = date.match(/^(\d{4})-(\d{2})(?:-xx)?$/);
  if (unknownDay) {
    return new Intl.DateTimeFormat("sv-SE", {
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    }).format(new Date(`${unknownDay[1]}-${unknownDay[2]}-01T12:00:00Z`));
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date || "Okänt";
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(parsed.valueOf()) ? date : swedishDate.format(parsed);
}

function displayDate(letter) {
  return letter.dateLabel || formatDate(letter.date);
}

function archiveYear(letter) {
  return letter.archiveYear || (letter.date || "").match(/^\d{4}/)?.[0] || "Okänt år";
}

function sortValue(letter) {
  return letter.sortDate || letter.date || "";
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function dateTimeAttribute(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? ` datetime="${date}"` : "";
}

function senderLabel(letter) {
  if (!Number.isFinite(letter.senderAge)) return letter.from;

  const compositeSender = String(letter.from).match(
    /^(.+?)(\s+(?:och|and)\s+|\s*[,\u0026]\s*)(.+)$/i
  );
  if (compositeSender) {
    return `${compositeSender[1]} (${letter.senderAge} år)${compositeSender[2]}${compositeSender[3]}`;
  }

  return `${letter.from}, ${letter.senderAge} år`;
}

function correspondenceDirection(letter) {
  const normalizeName = (name) => String(name || "")
    .trim()
    .toLocaleLowerCase("sv-SE");
  const from = normalizeName(letter.from);
  const to = normalizeName(letter.to);
  const includesPerson = (names, firstName) => names
    .split(/\s+(?:och|and)\s+|\s*[,\u0026]\s*/)
    .some((name) => name === firstName || name === `${firstName} sandlund`);
  const isUrban = (name) => includesPerson(name, "urban");
  const isUlf = (name) => includesPerson(name, "ulf");

  if (isUrban(from) && isUlf(to)) return "urban-to-ulf";
  if (isUlf(from) && isUrban(to)) return "ulf-to-urban";
  return "";
}

function letterPageCount(letter) {
  return letter.items.filter((item) => item.type === "page").length;
}

function attachmentCount(letter) {
  return letter.items.filter((item) => item.type === "attachment").length;
}

function documentType(document) {
  return documentTypes[document.type] || documentTypes.letter;
}

function imagePath(item) {
  return item.image;
}

function imageFileName(item) {
  return item.image.split("/").pop();
}

function createPlaceholder(item, compact = false) {
  const placeholder = document.createElement("div");
  placeholder.className = `image-placeholder${compact ? " image-placeholder--compact" : ""}`;
  placeholder.setAttribute("role", "img");
  placeholder.setAttribute("aria-label", `${item.label}. Bilden saknas.`);
  placeholder.innerHTML = `
    <span class="placeholder-mark" aria-hidden="true">✦</span>
    <strong>${item.label}</strong>
    <span>${imageFileName(item)}</span>
    <small>Originalbild kommer senare</small>
  `;
  return placeholder;
}

function createArchiveImage(letter) {
  const preferredTypes = documentType(letter).previewItemTypes;
  const envelope =
    preferredTypes.map((type) => letter.items.find((item) => item.type === type)).find(Boolean) ||
    letter.items.find((item) => item.type.startsWith("envelope")) ||
    letter.items[0];
  const frame = document.createElement("div");
  frame.className = "card-image";

  if (!envelope) {
    frame.append(
      createPlaceholder({ label: "Kuvert", image: "Bild saknas" }, true)
    );
    return frame;
  }

  const image = new Image();
  image.src = imagePath(envelope);
  image.alt = envelope.label;
  image.loading = "lazy";
  image.addEventListener("error", () => image.replaceWith(createPlaceholder(envelope, true)));
  frame.append(image);
  return frame;
}

function renderArchive() {
  activeLetter = null;
  document.title = "LetterArchive – Arkiv";
  const years = letters.map(archiveYear).filter(year => /^\d{4}$/.test(year));
  const yearRange = years.length
    ? `${Math.min(...years)}${Math.min(...years) === Math.max(...years) ? "" : `–${Math.max(...years)}`}`
    : "Inga årtal";
  const section = document.createElement("section");
  section.className = "archive";
  section.setAttribute("aria-labelledby", "archive-heading");
  section.innerHTML = `
    <header class="archive-introduction">
      <div class="archive-introduction-copy">
        <h1 id="archive-heading">Arkiv</h1>
        <p>En samling försändelser från Urban till kusinen Ulf.<br>Original, bilagor, fristående arkivfynd och transkriberad text.</p>
        <p class="archive-statistics">${letters.length} objekt <span aria-hidden="true">•</span> ${yearRange}</p>
      </div>
      <figure class="archive-portrait">
        <img src="assets/images/urban-ulf.jpg" alt="Urban och Ulf" width="4000" height="3000">
        <figcaption>Urban och Ulf</figcaption>
      </figure>
    </header>
  `;

  const byYear = Map.groupBy
    ? Map.groupBy(letters, archiveYear)
    : letters.reduce((groups, letter) => {
        const year = archiveYear(letter);
        if (!groups.has(year)) groups.set(year, []);
        groups.get(year).push(letter);
        return groups;
      }, new Map());

  [...byYear.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([year, yearLetters], yearIndex) => {
      const yearSection = document.createElement("section");
      yearSection.className = "year-group";
      yearSection.innerHTML = `<h2><button class="year-toggle" type="button" aria-expanded="${!collapsedArchiveYears.has(year)}" aria-controls="archive-year-${yearIndex}"><span>${escapeHtml(year)}</span><span class="year-chevron" aria-hidden="true"></span></button></h2>`;
      const grid = document.createElement("div");
      grid.className = "letter-grid";
      grid.id = `archive-year-${yearIndex}`;
      grid.hidden = collapsedArchiveYears.has(year);
      const toggle = yearSection.querySelector(".year-toggle");
      toggle.addEventListener("click", () => {
        grid.hidden = !grid.hidden;
        toggle.setAttribute("aria-expanded", String(!grid.hidden));
        if (grid.hidden) collapsedArchiveYears.add(year);
        else collapsedArchiveYears.delete(year);
      });

      yearLetters
        .sort((a, b) => sortValue(a).localeCompare(sortValue(b)))
        .forEach((letter) => {
          const attachments = attachmentCount(letter);
          const kind = documentType(letter);
          const article = document.createElement("article");
          article.className = `letter-card ${correspondenceDirection(letter)}`.trim();
          article.append(createArchiveImage(letter));

          const details = document.createElement("div");
          details.className = "card-details";
          details.innerHTML = `
            <p class="document-type"><span aria-hidden="true">${kind.icon}</span> ${kind.badge}</p>
            <time${dateTimeAttribute(letter.date)}>${escapeHtml(displayDate(letter))}</time>
            <ul>
              ${letter.type === "artifact" ? `<li>${escapeHtml(letter.title)}</li>` : ""}
              ${letter.from ? `<li>${escapeHtml(senderLabel(letter))}</li>` : ""}
              ${letter.type === "letter" ? `<li>${letterPageCount(letter)} sidor</li>` : ""}
              ${attachments ? `<li>${attachments} ${attachments === 1 ? "bilaga" : "bilagor"}</li>` : ""}
              ${letter.writingType ? `<li>${writingTypeLabels[letter.writingType] || letter.writingType}</li>` : ""}
            </ul>
            <a class="open-letter" href="#brev/${encodeURIComponent(letter.id)}">
              ${kind.openLabel} <span aria-hidden="true">→</span>
            </a>
          `;
          article.append(details);
          grid.append(article);
        });

      yearSection.append(grid);
      section.append(yearSection);
    });

  app.replaceChildren(section);
  section.querySelectorAll(".open-letter").forEach((link) => {
    link.addEventListener("click", () => {
      archiveScrollPosition = window.scrollY;
    });
  });
  app.focus({ preventScroll: true });

  if (archiveScrollPosition !== null) {
    const scrollPosition = archiveScrollPosition;
    archiveScrollPosition = null;
    requestAnimationFrame(() => window.scrollTo(0, scrollPosition));
  }
}

function createOriginalImage(item) {
  const frame = document.createElement("button");
  frame.className = "original-frame";
  frame.type = "button";
  frame.setAttribute("aria-label", `Förstora ${item.label.toLowerCase()}`);

  const img = new Image();
  img.src = imagePath(item);
  img.alt = item.label;
  img.addEventListener("error", () => {
    frame.disabled = true;
    frame.removeAttribute("aria-label");
    img.replaceWith(createPlaceholder(item));
  });
  frame.append(img);
  frame.addEventListener("click", () => openViewer(item));
  return frame;
}

function createHistoricalArchivePhoto() {
  const item = {
    label: "Ulf i Urbans rum, Piteå",
    image: "letters/1975/1975-08-13/photo-ulf-urbans-room.jpg",
  };
  const section = document.createElement("section");
  section.className = "historical-archive-photo";
  section.innerHTML = `
    <h2>Ur arkivet</h2>
    <figure>
      <button type="button" aria-label="Förstora Ulf i Urbans rum, Piteå">
        <img src="${item.image}" alt="Ulf i Urbans rum, Piteå">
      </button>
      <figcaption>Ulf i Urbans rum, Piteå<br>Foto från ungefär samma period.</figcaption>
    </figure>
  `;
  section.querySelector("button").addEventListener("click", () => openViewer(item));
  return section;
}

function imagePositionLabel(letter, index) {
  const item = letter.items[index];
  return `${item.label} · ${index + 1} av ${letter.items.length}`;
}

function createRelatedImage(image, headingText = "Kompletterande arkivbild") {
  const section = document.createElement("aside");
  section.className = "historical-archive-photo related-image";
  const heading = document.createElement("h2");
  heading.textContent = headingText;
  const figure = document.createElement("figure");
  const caption = document.createElement("figcaption");
  caption.textContent = image.caption;
  figure.append(createOriginalImage(image), caption);
  section.append(heading, figure);
  return section;
}

function updateItem() {
  const item = activeLetter.items[activeImageIndex];
  const stage = app.querySelector(".original-stage");
  stage.replaceChildren();
  if (!item) {
    stage.textContent = "Inga bilder registrerade.";
    app.querySelector(".transcription-page").replaceChildren();
    app.querySelector(".image-position").textContent = "0 bilder";
    app.querySelector(".previous-image").disabled = true;
    app.querySelector(".next-image").disabled = true;
    return;
  }
  if (item.type === "attachment") {
    stage.append(createItemHeading(item));
  }
  stage.append(createOriginalImage(item));
  for (const image of item.relatedImages || []) {
    stage.append(createRelatedImage(image));
  }
  updateTranscription(item);
  app.querySelector(".image-position").textContent =
    imagePositionLabel(activeLetter, activeImageIndex);
  app.querySelector(".previous-image").disabled = activeImageIndex === 0;
  app.querySelector(".next-image").disabled =
    activeImageIndex === activeLetter.items.length - 1;
}

function createItemHeading(item) {
  const heading = document.createElement("header");
  heading.className = "item-heading";

  const label = document.createElement("h2");
  label.textContent = item.label;
  heading.append(label);

  if (item.title) {
    const title = document.createElement("p");
    title.textContent = item.title;
    heading.append(title);
  }

  return heading;
}

function moveImage(direction) {
  if (!activeLetter) return;
  if (usesContinuousReader(activeLetter)) return;
  const nextIndex = activeImageIndex + direction;
  if (nextIndex < 0 || nextIndex >= activeLetter.items.length) return;
  activeImageIndex = nextIndex;
  updateItem();
}

function createTranscription() {
  const panel = document.createElement("section");
  panel.className = "transcription-panel";
  panel.hidden = true;
  panel.innerHTML = '<article class="transcription-page"></article>';
  return panel;
}

function updateTranscription(item, article = app.querySelector(".transcription-page")) {
  article.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = item.label;
  article.append(heading);

  if (item.title) {
    const title = document.createElement("p");
    title.className = "item-title";
    title.textContent = item.title;
    article.append(title);
  }

  if (item.transcriptionNote) {
    const note = document.createElement("p");
    note.className = "transcription-note";
    note.textContent = item.transcriptionNote;
    article.append(note);
  }

  if (item.transcription) {
    const transcriptionSection = document.createElement("section");
    transcriptionSection.className = "item-transcription";
    const transcriptionHeading = document.createElement("h3");
    transcriptionHeading.textContent = "Transkription";
    const transcription = document.createElement("p");
    transcription.className = "transcription-text";
    transcription.textContent = item.transcription;
    transcriptionSection.append(transcriptionHeading, transcription);
    let remainingText = item.transcription;
    let currentText = transcription;
    for (const image of item.relatedImages || []) {
      const anchor = image.afterText ? remainingText.indexOf(image.afterText) : -1;
      if (anchor < 0) {
        transcriptionSection.append(createRelatedImage(image));
        continue;
      }
      const end = anchor + image.afterText.length;
      currentText.textContent = remainingText.slice(0, end);
      remainingText = remainingText.slice(end);
      currentText = document.createElement("p");
      currentText.className = "transcription-text";
      currentText.textContent = remainingText;
      transcriptionSection.append(createRelatedImage(image), currentText);
    }
    article.append(transcriptionSection);
  }

  if (item.description) {
    const descriptionSection = document.createElement("section");
    descriptionSection.className = "item-description";
    const descriptionHeading = document.createElement("h3");
    descriptionHeading.textContent = "Beskrivning";
    const description = document.createElement("p");
    description.textContent = item.description;
    descriptionSection.append(descriptionHeading, description);
    if (item.observation) {
      const heading = document.createElement("h3");
      heading.textContent = "Iakttagelse";
      const observation = document.createElement("p");
      observation.textContent = item.observation;
      descriptionSection.append(heading, observation);
    }
    article.append(descriptionSection);
  }

  if (!item.transcription && !item.description) {
    const missingText = document.createElement("p");
    missingText.className = "missing-transcription";
    missingText.textContent =
      "Ingen text eller beskrivning registrerad för detta objekt ännu.";
    article.append(missingText);
  }
}

function sectionPlainText(markdown) {
  return markdown
    .replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, "")
    .replace(/^#{2,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/ {2}$/gm, "")
    .replace(/^---\s*$/gm, "")
    .trim();
}

function normalizedSectionTitle(title) {
  return title
    .trim()
    .toLocaleLowerCase("sv-SE")
    .replace(/[–—]/g, "-");
}

function isPrimarySectionTitle(title) {
  const normalized = normalizedSectionTitle(title);

  return (
    primarySectionTitles.has(normalized) ||
    /^(brev|letter|vykort|postcard)(?:\s+\d{4}-\d{2}-\d{2})?$/.test(normalized) ||
    /^(?:vykort|kuvert)(?:ets?)?\s*(?:-\s*)?(?:fram|bak)sida$/.test(normalized) ||
    /^(?:page|sida)\s+\d+$/.test(normalized)
  );
}

function isOpenStructuralSectionTitle(title) {
  const normalized = normalizedSectionTitle(title);
  return (
    openStructuralSectionTitles.has(normalized) ||
    /^\d{4}-\d{2}-\d{2}(?:\s+-\s+.*)?$/.test(normalized) ||
    /^(?:brev(?:et)?|letter)(?:\s+.*)?$/.test(normalized) ||
    /^(?:bilaga|attachment)\s+\d+(?:\s+-\s+.*)?$/.test(normalized) ||
    /^(?:page|sida|ark)\s+\d+(?:\s+-\s+.*)?$/.test(normalized)
  );
}

function createSectionContent(content, cleanMarkdown = true) {
  const paragraph = document.createElement("p");
  const text = cleanMarkdown ? sectionPlainText(content) : content;
  // Editorial notes may link to another verified archive object. Keep all
  // labels as text and use the same internal route as the archive cards.
  let end = 0;
  if (cleanMarkdown) {
    for (const match of text.matchAll(/\[([^\]\n]+)\]\(#brev\/([^\s)]+)\)/g)) {
      const target = letters.find(letter => encodeURIComponent(letter.id) === match[2]);
      if (!target) continue;
      paragraph.append(document.createTextNode(text.slice(end, match.index)));
      const link = document.createElement("a");
      link.href = `#brev/${encodeURIComponent(target.id)}`;
      link.textContent = match[1];
      paragraph.append(link);
      end = match.index + match[0].length;
    }
  }
  paragraph.append(document.createTextNode(text.slice(end)));
  return paragraph;
}

function createCollapsibleSection(title, content, cleanMarkdown = true) {
  const details = document.createElement("details");
  details.className = "letter-summary letter-collapsible-section";

  const toggle = document.createElement("summary");
  toggle.className = "letter-collapsible-toggle";

  const chevron = document.createElement("span");
  chevron.className = "letter-collapsible-chevron";
  chevron.setAttribute("aria-hidden", "true");

  const heading = document.createElement("span");
  heading.className = "letter-collapsible-heading";
  heading.textContent = title;

  const body = document.createElement("div");
  body.className = "letter-collapsible-content";
  body.append(createSectionContent(content, cleanMarkdown));

  toggle.append(chevron, heading);
  details.append(toggle, body);
  return details;
}

function createOpenAdditionalSection(title, content, index) {
  const section = document.createElement("section");
  section.className = "letter-summary letter-additional-section";
  const heading = document.createElement("h2");
  heading.id = `letter-additional-section-${index + 1}`;
  heading.textContent = title;
  section.setAttribute("aria-labelledby", heading.id);
  section.append(heading, createSectionContent(content));
  return section;
}

function appendAdditionalSections(view, letter) {
  const sections = (letter.sections || []).filter(
    (section) =>
      section?.title &&
      section?.content &&
      !isPrimarySectionTitle(section.title)
  );

  sections.forEach((archiveSection, index) => {
    const section = isOpenStructuralSectionTitle(archiveSection.title)
      ? createOpenAdditionalSection(archiveSection.title, archiveSection.content, index)
      : createCollapsibleSection(archiveSection.title, archiveSection.content);
    if (["1976-10-29", "1978-08-24"].includes(letter.id) && archiveSection.title !== "Arkivnotis" && archiveSection.content.includes("**")) {
      const paragraph = section.querySelector("p");
      const parts = archiveSection.content.split(/\*\*([^*\n]+)\*\*/g);
      paragraph.replaceChildren(...parts.map((part, i) => {
        if (i % 2 === 0) return document.createTextNode(part);
        const strong = document.createElement("strong");
        strong.textContent = part;
        return strong;
      }));
    }
    if (letter.readerLayout === "continuous" && archiveSection.title === "Arkivnotis") {
      view.querySelector(".letter-heading").after(section);
    } else {
      view.append(section);
    }
  });

  if (letter.id === "1976-05-xx") {
    const observations = sections.find(section => section.title === "Iakttagelser");
    if (observations) {
      const list = document.createElement("ul");
      observations.content.split(/\r?\n\r?\n/).forEach(bullet => {
        const item = document.createElement("li");
        item.textContent = sectionPlainText(bullet.replace(/^- /, ""));
        list.append(item);
      });
      const details = [...view.querySelectorAll("details")].find(section =>
        section.querySelector(".letter-collapsible-heading")?.textContent === "Iakttagelser");
      details.querySelector(".letter-collapsible-content").replaceChildren(list);
    }
  }
}

function renderContinuousLetter(letter, view) {
  view.classList.add("continuous-reading");
  view.querySelector(".image-navigation").remove();
  const originals = view.querySelector(".original-stage");
  const text = view.querySelector(".transcription-page");
  text.classList.add("continuous-document");
  const pages = letter.items.filter(item => item.type === "page");
  const otherItems = letter.items.filter(item => item.type !== "page");

  function appendItem(item, originalTarget, textTarget) {
    const original = document.createElement("section");
    original.className = "continuous-original-page";
    original.append(createItemHeading(item), createOriginalImage(item));
    for (const image of item.relatedImages || []) original.append(createRelatedImage(image));
    originalTarget.append(original);
    // This source is one authoritative logical sequence, spanning two sheets.
    // The second physical original has no separate transcription to render.
    if (letter.id === "1978-09-29" && item.type === "page" && !item.transcription) return;
    const transcription = document.createElement("section");
    transcription.className = "continuous-text-page";
    updateTranscription(item, transcription);
    if (letter.id === "1976-10-29" && item.type === "page") {
      // Keep indented lines and the X drawing intact without widening the prose.
      const body = transcription.querySelector(".transcription-text");
      const source = body.textContent;
      const positioned = /^(?: {10,}\S[^\n]*|X[X ]+)(?:\n(?: {10,}\S[^\n]*|X[X ]+))*/gm;
      const nodes = [];
      let end = 0;
      for (const match of source.matchAll(positioned)) {
        const block = document.createElement("span");
        block.className = "continuous-recipe continuous-spatial";
        block.tabIndex = 0;
        block.setAttribute("role", "region");
        block.setAttribute("aria-label", item.label + ", bevarad uppställning");
        block.textContent = match[0];
        nodes.push(document.createTextNode(source.slice(end, match.index)), block);
        end = match.index + match[0].length;
      }
      if (nodes.length) body.replaceChildren(...nodes, document.createTextNode(source.slice(end)));
    }
    if (letter.id === "1979-01-27") {
      // Preserve every reviewed line; fixed-width listings scroll locally.
      transcription.querySelectorAll(".transcription-text").forEach(text => {
        text.classList.add("continuous-preserved");
        if (item.type === "page" && [3, 5, 6, 12, 20, 23].includes(item.page)) {
          text.classList.add("continuous-recipe");
          text.tabIndex = 0;
          text.setAttribute("role", "region");
          text.setAttribute("aria-label", `${item.label}, bevarad uppställning`);
        }
      });
    }
    if (letter.id === "1976-08-07" || letter.id === "1976-08-27" || letter.id === "1976-09-xx" || letter.id === "1976-11-14" || letter.id === "1976-12-30" || letter.id === "1977-01-18" || letter.id === "1977-03-02" || letter.id === "1977-04-03") {
      // Preserve the manually reviewed lines and spacing on these originals.
      transcription.querySelectorAll(".transcription-text").forEach(text => {
        text.classList.add("continuous-preserved");
      });
    }
    if (letter.id === "1976-09-xx") {
      // Source writer annotations are editorial; preserve their bracketed text.
      transcription.querySelectorAll(".transcription-text").forEach(text => {
        const source = text.textContent, nodes = []; let end = 0;
        for (const match of source.matchAll(/\*\*(\[[^\]\n]+skriver[^\]\n]*\])\*\*/g)) {
          nodes.push(document.createTextNode(source.slice(end, match.index)));
          const label = document.createElement("strong"); label.textContent = match[1];
          nodes.push(label); end = match.index + match[0].length;
        }
        nodes.push(document.createTextNode(source.slice(end))); text.replaceChildren(...nodes);
      });
    }
    if (letter.id === "1975-08-27") {
      // Keep reviewed line breaks; interpret only the source's inline emphasis.
      // The scans remain the authority for drawings and spatial wordplay.
      transcription.querySelectorAll(".transcription-text").forEach(text => {
        const source = text.textContent;
        const nodes = [];
        let end = 0;
        for (const match of source.matchAll(/\*\*([^*]+)\*\*|\*([^*\n]+)\*/g)) {
          nodes.push(document.createTextNode(source.slice(end, match.index)));
          const emphasis = document.createElement(match[1] ? "strong" : "em");
          emphasis.textContent = match[1] || match[2];
          if (match[1] === "Fruktansvärt.") emphasis.className = "frasse-exclamation";
          nodes.push(emphasis);
          end = match.index + match[0].length;
        }
        nodes.push(document.createTextNode(source.slice(end)));
        text.replaceChildren(...nodes);
        text.classList.add("continuous-preserved");
      });
    }
    if (letter.id === "1978-09-29") {
      if (item.type === "page") transcription.querySelector("h2").textContent = "Brevet i läsordning";
      else if (item.type.startsWith("envelope")) {
        // Render legacy editorial bold labels without exposing Markdown syntax.
        transcription.querySelectorAll(".transcription-text").forEach(text => {
          text.textContent = text.textContent.replace(/\*\*([^*]+)\*\*/g, "$1");
        });
      }
    }
    if (letter.id === "1976-05-xx") {
      // Twelve notes on two sheets: preserve the reviewed sequence verbatim.
      transcription.querySelectorAll(".transcription-text").forEach(text => {
        text.classList.add("continuous-preserved");
        if (item.type !== "page" || item.page !== 1) return;
        const source = text.textContent;
        const start = source.indexOf("DUM NORRMAN        SMART");
        const end = source.indexOf(source.includes("\r\n") ? "\r\n\r\nHej Ulf." : "\n\nHej Ulf.", start);
        if (start < 0 || end < 0) return;
        // Same local scrolling/monospace pattern as the two-column recipe.
        const diagram = document.createElement("span");
        diagram.className = "continuous-recipe continuous-spatial";
        diagram.tabIndex = 0;
        diagram.setAttribute("role", "region");
        diagram.setAttribute("aria-label", "Skämt med skattkista i bevarad uppställning");
        diagram.textContent = source.slice(start, end);
        text.replaceChildren(document.createTextNode(source.slice(0, start)), diagram,
          document.createTextNode(source.slice(end)));
      });
    }
    if (item.type === "page") {
      // Reflow physical line endings while keeping the exact source text in
      // the DOM, including paragraph breaks and transcription annotations.
      transcription.querySelectorAll(".transcription-text").forEach(text => {
        if (letter.readerLayout === "continuous") {
          text.classList.add("continuous-preserved");
          return;
        }
        if (letter.id === "1979-01-27") return;
        if (letter.id === "1975-08-27" || letter.id === "1976-05-xx" || letter.id === "1976-08-07" || letter.id === "1976-08-27" || letter.id === "1976-09-xx" || letter.id === "1976-11-14" || letter.id === "1976-12-30" || letter.id === "1977-01-18" || letter.id === "1977-03-02" || letter.id === "1977-04-03") return;
        if (letter.id === "1978-07-25" || letter.id === "1974-02-12" || letter.id === "1974-02-19" || letter.id === "1978-09-29" || letter.id === "1974-03-05" || letter.id === "1974-08-23" || letter.id === "1975-05-29" || letter.id === "1975-07-22" || letter.id === "1976-04-20") {
          // SPECIAL: line structure and spacing carry meaning in the rebuses
          // and vertical text. Keep the entire reviewed transcription intact.
          text.classList.add("continuous-preserved");
          if (letter.id === "1974-02-19" && item.page === 1) {
            const source = text.textContent;
            const start = source.indexOf("Recept:\n");
            if (start >= 0) {
              const recipe = document.createElement("span");
              recipe.className = "continuous-recipe";
              recipe.tabIndex = 0;
              recipe.setAttribute("role", "region");
              recipe.setAttribute("aria-label", "Recept i två kolumner");
              recipe.textContent = source.slice(start);
              text.replaceChildren(document.createTextNode(source.slice(0, start)), recipe);
            }
          }
          return;
        }
        const paragraphs = text.textContent.match(/[^]+?(?:\n\s*\n|$)/g) || [];
        text.replaceChildren(...paragraphs.map(content => {
          const paragraph = document.createElement("span");
          paragraph.className = "continuous-paragraph";
          if (letter.id === "1972-12-10" && /^[ \t]+\S/m.test(content)) {
            // Preserve positioned headings/sign-off as separate blocks; prose reflows.
            paragraph.classList.add("continuous-positioned");
            paragraph.classList.add(content.trim() === "8/12-72" ? "positioned-date" : "positioned-signoff");
          }
          paragraph.textContent = content;
          return paragraph;
        }));
      });
      const description = transcription.querySelector(".item-description");
      if (description) {
        const details = document.createElement("details");
        details.className = "continuous-page-description";
        const summary = document.createElement("summary");
        summary.textContent = "Beskrivning av sidan";
        details.append(summary, description);
        transcription.append(details);
      }
    }
    textTarget.append(transcription);
  }

  pages.forEach(item => appendItem(item, originals, text));
  if (otherItems.length) {
    const makeMaterial = () => {
      const section = document.createElement("details");
      section.className = "continuous-material";
      const summary = document.createElement("summary");
      summary.textContent = letter.id === "1976-10-29" ? "Vykort med monterat kuvert" : "Kuvert och övrigt material";
      section.append(summary);
      return section;
    };
    const originalMaterial = makeMaterial();
    const textMaterial = makeMaterial();
    textMaterial.classList.add("transcription-page");
    otherItems.forEach(item => appendItem(item, originalMaterial, textMaterial));
    if (letter.id === "1976-10-29") {
      const card = letter.sections.find(section => section.title === "Vykort");
      if (card) textMaterial.append(createCollapsibleSection("Utförlig beskrivning av vykortet", card.content));
    }
    view.querySelector("#original-panel").append(originalMaterial);
    view.querySelector("#transcription-panel").append(textMaterial);
  }
}

function createArchivePhoto(photo) {
  const section = createRelatedImage(photo, photo.label);
  section.classList.add("supplementary-archive-photo");
  return section;
}

function renderLetter(letter) {
  activeLetter = letter;
  activeImageIndex = 0;
  document.title = `${displayDate(letter)} – LetterArchive`;

  const kind = documentType(letter);
  const detailMeta = letter.type === "letter"
    ? `${letter.writingType ? `${writingTypeLabels[letter.writingType] || letter.writingType} · ` : ""}${letterPageCount(letter)} sidor`
    : kind.label;
  const view = document.createElement("article");
  view.className = `letter-view ${correspondenceDirection(letter)}`.trim();
  view.innerHTML = `
    <a class="back-link" href="#"><span aria-hidden="true">←</span> Tillbaka till arkivet</a>
    <header class="letter-heading">
      <p class="eyebrow">${detailMeta}</p>
      <h1><time${dateTimeAttribute(letter.date)}>${escapeHtml(displayDate(letter))}</time></h1>
      ${letter.type === "artifact" ? `<p>${escapeHtml(letter.title)}</p>` : `<p>${senderLabel(letter)} <span aria-hidden="true">→</span> ${letter.to}</p>`}
    </header>
    <div class="mode-tabs" role="tablist" aria-label="Välj visningsläge">
      <button id="original-tab" class="mode-tab is-active" role="tab" aria-selected="true" aria-controls="original-panel" type="button">Original</button>
      <button id="transcription-tab" class="mode-tab" role="tab" aria-selected="false" aria-controls="transcription-panel" type="button">Text</button>
    </div>
    <section id="original-panel" class="original-panel" role="tabpanel" aria-labelledby="original-tab">
      <div class="original-stage"></div>
      <p class="image-hint">Tryck på bilden för att se den i större format.</p>
    </section>
  `;

  if (letter.id === "1975-08-13") {
    view.querySelector("#original-panel").append(createHistoricalArchivePhoto());
  }

  const transcription = createTranscription();
  transcription.id = "transcription-panel";
  transcription.setAttribute("role", "tabpanel");
  transcription.setAttribute("aria-labelledby", "transcription-tab");
  view.append(transcription);

  const navigation = document.createElement("nav");
  navigation.className = "image-navigation";
  navigation.setAttribute("aria-label", letter.type === "artifact" ? "Bläddra bland arkivfyndets bilder" : `Bläddra bland ${kind.label.toLowerCase()}ets delar`);
  navigation.innerHTML = `
    <button class="previous-image" type="button"><span aria-hidden="true">←</span> Föregående</button>
    <p class="image-position" aria-live="polite"></p>
    <button class="next-image" type="button">Nästa <span aria-hidden="true">→</span></button>
  `;
  view.append(navigation);

  if (letter.archivePhoto) {
    view.append(createArchivePhoto(letter.archivePhoto));
  }
  for (const photo of letter.archivePhotos || []) {
    view.append(createArchivePhoto(photo));
  }

  // Supplementary archival cards follow the complete letter, before analysis.
  if (letter.id === "1976-11-14") {
    view.append(createRelatedImage({
      label: "Telefunken Star Clock 101",
      image: "letters/1976/1976-11-14/related/telefunken-star-clock.png",
      caption: "Telefunken Star Clock 101. Samma modell av klockradio som Urban fick av sina föräldrar på sin 14-årsdag den 13 november 1976. Bilden är en senare återfunnen referensbild, inte ett fotografi av Urbans egen radio."
    }));
  }
  if (letter.id === "1972-12-10" || letter.id === "1974-09-17" || letter.id === "1974-08-23" || letter.id === "1976-08-27") {
    const isCyclingPhoto = letter.id === "1976-08-27";
    const isSafe = letter.id === "1972-12-10";
    const isCamera = letter.id === "1974-08-23";
    const heading = isCyclingPhoto ? "Historiskt fotografi" : isSafe || isCamera ? "Bevarat föremål" : "Personer i brevet";
    const title = isCyclingPhoto ? "Urban med sin tävlingscykel" : isCamera ? "Agfa Agfamatic" : isSafe ? "Barnkassaskåp – Junior-Safe" : "Urban och Frasse";
    const text = isCyclingPhoto ? "Urban med sin tävlingscykel, omkring 1975–1976. Fotot är från samma period som cykeltävlingarna Dubbeltrampen och Hortlax Cup, som omnämns i brevet." : isCamera ? "Kameran som Urban skriver om i brevet, inköpt av hans föräldrar." : isSafe
      ? "Kassaskåpet som Urban skriver om i brevet finns fortfarande bevarat."
      : "Urban och Frasse, fotograferade under samma period som brevet skrevs.";
    const reference = document.createElement("section");
    reference.className = "letter-summary preserved-object";
    reference.setAttribute("aria-labelledby", "preserved-object-heading");
    reference.innerHTML = `
      <h2 id="preserved-object-heading">${heading}</h2>
      <div class="preserved-object-content">
        <div>
          <h3>${title}</h3>
          <p>${text}</p>
        </div>
      </div>
    `;
    reference.querySelector(".preserved-object-content").prepend(createOriginalImage({
      label: title,
      image: isCyclingPhoto ? "letters/1976/1976-08-27/urban-tavlingscykel-ca-1975-1976.jpg" : isCamera ? "letters/1974/1974-08-23/agfamatic-camera.jpeg" : isSafe
        ? "letters/1972/1972-12-10/artifact-junior-safe.jpg"
        : "letters/1974/1974-09-17/urban-frasse.jpg"
    }));
    view.append(reference);
  }

  if (letter.type === "artifact" && letter.metadata?.length) {
    view.append(createCollapsibleSection("Arkivuppgifter", letter.metadata.map(({ label, value }) => `${label}: ${value}`).join("\n"), false));
  }

  if (letter.summary) {
    view.append(createCollapsibleSection("Sammanfattning", letter.summary, false));
  }

  appendAdditionalSections(view, letter);

  app.replaceChildren(view);

  view.querySelector(".previous-image").addEventListener("click", () => moveImage(-1));
  view.querySelector(".next-image").addEventListener("click", () => moveImage(1));
  view.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.addEventListener("click", () => setMode(tab.id === "original-tab"));
  });
  if (usesContinuousReader(letter)) renderContinuousLetter(letter, view);
  else updateItem();
  app.focus({ preventScroll: true });
  requestAnimationFrame(() => window.scrollTo({
    top: 0,
    left: 0,
    behavior: usesContinuousReader(letter) ? "instant" : "auto"
  }));
}

function setMode(showOriginal) {
  const originalTab = app.querySelector("#original-tab");
  const transcriptionTab = app.querySelector("#transcription-tab");
  const originalPanel = app.querySelector("#original-panel");
  const transcriptionPanel = app.querySelector("#transcription-panel");

  originalTab.classList.toggle("is-active", showOriginal);
  transcriptionTab.classList.toggle("is-active", !showOriginal);
  originalTab.setAttribute("aria-selected", String(showOriginal));
  transcriptionTab.setAttribute("aria-selected", String(!showOriginal));
  originalPanel.hidden = !showOriginal;
  transcriptionPanel.hidden = showOriginal;
}

function openViewer(item) {
  lastFocusedElement = document.activeElement;
  const fullImage = new Image();
  fullImage.src = imagePath(item);
  fullImage.alt = item.label;
  viewerContent.replaceChildren(fullImage);
  viewer.hidden = false;
  document.body.classList.add("viewer-open");
  viewerClose.focus();
}

function closeViewer() {
  viewer.hidden = true;
  viewerContent.replaceChildren();
  document.body.classList.remove("viewer-open");
  lastFocusedElement?.focus({ preventScroll: true });
}

function handleRoute() {
  const match = location.hash.match(/^#brev\/(.+)$/);
  if (!match) {
    renderArchive();
    return;
  }
  const requestedId = decodeURIComponent(match[1]);
  const resolvedId = legacyLetterIds.get(requestedId) || requestedId;
  if (resolvedId !== requestedId) history.replaceState(null, "", `#brev/${resolvedId}`);
  const letter = letters.find((item) => item.id === resolvedId);
  if (letter) renderLetter(letter);
  else {
    app.innerHTML = `
      <section class="error-message">
        <h1>Objektet kunde inte hittas</h1>
        <p><a href="#">Tillbaka till arkivet</a></p>
      </section>
    `;
  }
}

async function loadArchive() {
  try {
    const response = await fetch("letters.json");
    if (!response.ok) throw new Error("Kunde inte läsa letters.json");
    const data = await response.json();
    letters = data.letters.map(normalizeLetter);
    letters.forEach(letter => collapsedArchiveYears.add(archiveYear(letter)));
    handleRoute();
  } catch (error) {
    app.innerHTML = `
      <section class="error-message" role="alert">
        <h1>Arkivet kunde inte öppnas</h1>
        <p>Kontrollera att webbplatsen körs via en webbserver och att <code>letters.json</code> finns.</p>
      </section>
    `;
    console.error(error);
  }
}

function normalizeLetter(letter) {
  // `type` historically described the writing style. Only registered document
  // types are interpreted as document types; all legacy records remain letters.
  const isDocumentType = Object.hasOwn(documentTypes, letter.type);
  const normalized = {
    ...letter,
    type: isDocumentType ? letter.type : "letter",
    writingType: letter.writingType || (isDocumentType ? undefined : letter.type)
  };

  if (normalized.items || normalized.type === "postcard") return normalizeDocumentItems(normalized);

  const legacyPages = letter.transcription?.pages || [];
  return {
    ...normalized,
    items: (letter.images || []).map((image) => {
      const legacyTranscription = legacyPages.find(
        (page) => image.kind === "page" && page.page === image.page
      );
      return {
        type:
          image.kind === "page"
            ? "page"
            : image.file === "envelope-front.jpg"
              ? "envelope-front"
              : "envelope-back",
        page: image.page,
        label: image.label,
        image: `${letter.folder || ""}${image.file}`,
        transcription: legacyTranscription?.text || "",
        transcriptionStatus: legacyTranscription
          ? letter.transcription?.status
          : undefined,
        transcriptionNote: legacyTranscription
          ? letter.transcription?.note
          : undefined,
        description: ""
      };
    })
  };
}

function normalizeDocumentItems(document) {
  if (document.type !== "postcard") return document;

  const folder = document.folder || "";
  const suppliedItems = document.items || [];
  const items = suppliedItems.length
    ? suppliedItems
    : [
        { type: "front", label: "Front", image: `${folder}postcard-front.jpg` },
        { type: "back", label: "Back", image: `${folder}postcard-back.jpg` }
      ];

  return {
    ...document,
    items: items.map((item) => ({
      transcription: "",
      description: "",
      ...item,
      label: item.label || (item.type === "front" ? "Front" : item.type === "back" ? "Back" : item.type)
    }))
  };
}

window.addEventListener("hashchange", handleRoute);
document.addEventListener("keydown", (event) => {
  if (!viewer.hidden) {
    if (event.key === "Escape") closeViewer();
    return;
  }
  if (event.key === "ArrowLeft") moveImage(-1);
  if (event.key === "ArrowRight") moveImage(1);
});

viewerClose.addEventListener("click", closeViewer);
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) closeViewer();
});

app.addEventListener(
  "touchstart",
  (event) => {
    touchStartX = event.changedTouches[0].screenX;
  },
  { passive: true }
);
app.addEventListener(
  "touchend",
  (event) => {
    const distance = event.changedTouches[0].screenX - touchStartX;
    if (Math.abs(distance) > 55) moveImage(distance > 0 ? -1 : 1);
  },
  { passive: true }
);

loadArchive();
