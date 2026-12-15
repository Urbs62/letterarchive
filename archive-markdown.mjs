import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArtifact } from "./archive-artifact.mjs";

const DOCUMENT_FILES = {
  "letter.md": "letter",
  "postcard.md": "postcard",
  "artifact.md": "artifact"
};

function section(markdown, heading, level = "#{1,3}") {
  const lines = markdown.split(/\r?\n/);
  // Heading-looking text inside a transcription fence is historical content.
  let fence;
  const outsideFence = lines.map(line => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = undefined;
      return false;
    }
    return !fence;
  });
  const allowedLevel = new RegExp(`^(${level})\\s+${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i");
  const start = lines.findIndex((line, index) => outsideFence[index] && allowedLevel.test(line));
  if (start < 0) return "";
  const headingLevel = lines[start].match(/^#+/)[0].length;
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    const nextHeading = lines[index].match(/^(#+)\s+/);
    if (outsideFence[index] && nextHeading && nextHeading[1].length <= headingLevel) {
      end = index;
      break;
    }
  }
  return lines.slice(start + 1, end).map((line, offset) => outsideFence[start + 1 + offset] && /^---\s*$/.test(line) ? "" : line).join("\n").trim();
}

function field(markdown, name) {
  return section(markdown, name, "##");
}

function lineField(markdown, names) {
  for (const name of names) {
    const match = markdown.match(new RegExp(`^(?:-[\\t ]*)?${name}:[\\t ]*(.+?)[\\t ]*$`, "im"));
    if (match) return match[1].trim();
  }
  return "";
}

function metadataField(markdown, englishName, lineNames = []) {
  return field(markdown, englishName) || lineField(markdown, lineNames);
}

function itemContent(markdown, heading) {
  const block = section(markdown, heading);
  const labelled = (names) => {
    const escaped = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const match = block.match(new RegExp(
      `\\*\\*(?:${escaped}):?\\*\\*\\s*\\n+([\\s\\S]*?)(?=\\n+\\*\\*[^\\n]+:?\\*\\*|$)`,
      "i"
    ));
    return match?.[1].trim() || "";
  };
  const transcription = section(block, "Transcription", "###") || labelled(["Transkription", "Transcription"]);
  const description = section(block, "Description", "###") || labelled(["Beskrivning", "Description"]);
  const observation = section(block, "Observation", "###");
  return {
    transcription: transcription.match(/^```(?:text)?\n([\s\S]*?)\n```$/)?.[1] ?? (transcription || (description ? "" : block.replace(/^###\s+.*$/gim, "").trim())),
    description,
    ...(observation ? { observation } : {})
  };
}

function aliasedSection(markdown, headings, level) {
  for (const heading of headings) {
    const headingPattern = new RegExp(
      `^${level}\\s+${heading.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}\\s*$`,
      "im"
    );
    if (headingPattern.test(markdown)) {
      return { heading, content: section(markdown, heading, level) };
    }
  }
  return undefined;
}

/** Collect every level-one Markdown section without knowing its title. */
function topLevelSections(markdown) {
  const lines = markdown.split(/\r?\n/);
  const headings = [];

  lines.forEach((line, index) => {
    const match = line.match(/^#\s+(.+?)\s*$/);
    if (match) headings.push({ title: match[1], line: index });
  });

  return headings
    .map((heading, index) => {
      const end = headings[index + 1]?.line ?? lines.length;
      const content = lines
        .slice(heading.line + 1, end)
        .join("\n")
        .replace(/^---\s*$/gm, "")
        .trim();
      return { title: heading.title, content };
    })
    .filter(({ title }) => !["metadata", "kompletterande arkivfoto"].includes(title.toLowerCase()));
}

function parseArchivePhotos(markdown, folder) {
  const block = section(markdown, "Kompletterande arkivfoto", "#");
  if (!block) return {};
  const photos = block.split(/\n(?=## )/).map(entry => {
    const photo = entry.trim().match(/^## ([^\n]+)\n\n!\[[^\]\n]*\]\(([\w-]+\.(?:jpe?g|png|webp))\)\n\n([\s\S]+)$/i);
    if (!photo) throw new Error("Expected a title, local image and caption for the supplementary archive photo");
    return { label: photo[1], image: folder + photo[2], caption: photo[3] };
  });
  return photos.length === 1 ? { archivePhoto: photos[0] } : { archivePhotos: photos };
}

function discoveredImage(defaultName, documentImages) {
  const stem = path.parse(defaultName).name.toLowerCase();
  return documentImages.find((name) =>
    [".jpg", ".jpeg"].includes(path.extname(name).toLowerCase()) &&
    path.parse(name).name.toLowerCase() === stem
  ) || defaultName;
}

function parseLetter(markdown, folder, attachmentImages = [], documentImages = []) {
  const items = [];
  const envelopeSection = aliasedSection(markdown, ["Envelope", "Kuvert"], "#");
  const envelopeItems = [
    {
      headings: ["Front", "Framsida"],
      type: "envelope-front",
      label: "Kuvert framsida",
      image: "envelope-front.jpg"
    },
    {
      headings: ["Back", "Baksida"],
      type: "envelope-back",
      label: "Kuvert baksida",
      image: "envelope-back.jpg"
    },
    {
      headings: ["Inside", "Insida"],
      type: "envelope-inside",
      label: "Kuvert insida",
      image: "envelope-inside.jpg"
    }
  ];

  if (envelopeSection) {
    for (const { headings, type, label, image } of envelopeItems) {
      const itemSection = aliasedSection(envelopeSection.content, headings, "##");
      if (itemSection) {
        items.push({
          type,
          label: section(itemSection.content, "Label", "###") || label,
          image: `${folder}${discoveredImage(image, documentImages)}`,
          ...itemContent(envelopeSection.content, itemSection.heading)
        });
      }
    }
  }

  const notepadSection = aliasedSection(markdown, ["Anteckningsblock", "Notepad"], "#");
  if (notepadSection) {
    for (const [headings, side, label] of [
      [["Framsida", "Front"], "front", "Anteckningsblock framsida"],
      [["Baksida", "Back"], "back", "Anteckningsblock baksida"]
    ]) {
      const cover = aliasedSection(notepadSection.content, headings, "##");
      if (cover) {
        items.push({
          type: "attachment",
          label,
          image: `${folder}${discoveredImage(`notepad-${side}.jpg`, documentImages)}`,
          ...itemContent(notepadSection.content, cover.heading)
        });
      }
    }
  }

  const pagePattern = /^##\s+(?:Page|Sida)\s+(\d+)\s*$/gim;
  for (const match of markdown.matchAll(pagePattern)) {
    const page = Number(match[1]);
    const heading = match[0].replace(/^##\s+/, "").trim();
    // A page may use a lossless crop or another local image instead of the
    // default numbered photograph. Only read image links before its content.
    const pageHeader = section(markdown, heading, "##").split(/^###\s/m)[0];
    const explicitImage = pageHeader.match(/^!\[[^\]]*\]\(([^)]+)\)[\t ]*$/m)?.[1];
    if (explicitImage && (!/\.(?:png|jpe?g|webp)$/i.test(explicitImage)
      || /^(?:[a-z]+:|[\\/])/i.test(explicitImage) || explicitImage.split(/[\\/]/).includes(".."))) {
      throw new Error(`Expected a local page image: ${explicitImage}`);
    }
    items.push({
      type: "page",
      page,
      label: `Sida ${page}`,
      image: `${folder}${explicitImage || discoveredImage(`page-${String(page).padStart(2, "0")}.jpg`, documentImages)}`,
      ...itemContent(markdown, heading)
    });
  }

  const attachmentPattern = /^##[\t ]+(?:Attachment|Bilaga)[\t ]+(\d+)(?:[\t ]+[–—-][\t ]+([^\r\n]+))?[\t ]*\r?$/gim;
  for (const match of markdown.matchAll(attachmentPattern)) {
    const number = Number(match[1]);
    const defaultImage = `attachments/attachment-${String(number).padStart(2, "0")}.jpg`;
    items.push({
      type: "attachment",
      label: `Bilaga ${number}`,
      ...(match[2] ? {title: match[2].trim()} : {}),
      image: `${folder}${attachmentImages[number - 1] || defaultImage}`,
      ...itemContent(markdown, match[0].replace(/^##\s+/, "").trim())
    });
  }
  return items;
}

function parsePostcard(markdown, folder, documentImages = []) {
  const frontSection = aliasedSection(markdown, ["Front", "Framsida"], "##");
  const backSection = aliasedSection(markdown, ["Back", "Baksida"], "##");
  const frontHeading = frontSection?.heading || "Front";
  const backHeading = backSection?.heading || "Back";
  const front = itemContent(markdown, frontHeading);
  const back = itemContent(markdown, backHeading);
  if (frontHeading === "Framsida" && !front.description) {
    front.description = frontSection.content;
    front.transcription = "";
  }
  const backHasExplicitTranscription = /^\*\*(?:Transkription|Transcription):?\*\*/im.test(backSection?.content || "");
  if (backHeading === "Baksida" && !back.description && !backHasExplicitTranscription) {
    back.description = backSection.content;
    back.transcription = "";
  }
  const transcriptionBlock = section(markdown, "Transcription", "#") || section(markdown, "Transkription", "#");
  const transcription = section(transcriptionBlock, "Sida 1", "##") || transcriptionBlock;
  return [
    {
      type: "front",
      label: "Front",
      image: `${folder}${discoveredImage("postcard-front.jpg", documentImages)}`,
      transcription: front.transcription,
      description: front.description
    },
    {
      type: "back",
      label: "Back",
      image: `${folder}${discoveredImage("postcard-back.jpg", documentImages)}`,
      transcription: transcription || back.transcription,
      description: back.description
    }
  ];
}

/** Parse a letter.md, postcard.md or artifact.md into the archive JSON shape. */
export function parseArchiveMarkdown(markdown, { fileName, folder = "", id, attachmentImages = [], documentImages = [] } = {}) {
  const type = DOCUMENT_FILES[path.basename(fileName || "").toLowerCase()];
  if (!type) throw new Error("Expected letter.md, postcard.md or artifact.md");
  if (type === "artifact") return parseArtifact(markdown, { folder, id, documentImages });

  const sourceDate = metadataField(markdown, "Date", ["Datum"]);
  const writtenDate = lineField(markdown, ["Skrivstart"]) || sourceDate;
  const postmarkText = lineField(markdown, ["Poststämplat", "Poststämpel"]);
  const postmarked = /^okän[dt]$/i.test(postmarkText) ? "Okänt" : postmarkText;
  // Only a calendar date can override Datum/Date. Keep annotations on legacy
  // ISO postmarks, but never use unknown or uncertain prose as an identity.
  const postmarkDate = postmarked.match(/^\d{4}-\d{2}-\d{2}(?=\s|$)/)?.[0];
  const knownPostmark = postmarkDate && !Number.isNaN(Date.parse(postmarkDate))
    && new Date(postmarkDate).toISOString().slice(0, 10) === postmarkDate;
  const date = knownPostmark ? postmarked : sourceDate || writtenDate;
  const age = metadataField(markdown, "Sender Age", ["Urbans ålder", "Avsändarens ålder"]);
  const sourceType = metadataField(markdown, "Type", ["Typ"]);
  return {
    id: id || date,
    date,
    writtenDate: writtenDate && writtenDate !== date ? writtenDate : undefined,
    from: metadataField(markdown, "From", ["Avsändare"]),
    to: metadataField(markdown, "To", ["Mottagare"]),
    senderAge: Number.parseInt(age, 10) || undefined,
    type: /vykort|postcard/i.test(sourceType) ? "postcard" : type,
    writingType: metadataField(markdown, "Writing Type", ["Skrivtyp"]) || undefined,
    readerLayout: type === "letter" && lineField(markdown, ["Läsläge"]) === "sammanhängande" ? "continuous" : undefined,
    ...(type === "letter" ? parseArchivePhotos(markdown, folder) : {}),
    folder,
    postmarked: postmarked || undefined,
    fromPlace: lineField(markdown, ["Från"]) || undefined,
    toPlace: lineField(markdown, ["Till"]) || undefined,
    summary: section(markdown, "Summary", "#") || section(markdown, "Sammanfattning", "#"),
    sections: topLevelSections(markdown),
    items: type === "postcard"
      ? parsePostcard(markdown, folder, documentImages)
      : parseLetter(markdown, folder, attachmentImages, documentImages)
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { readFile, readdir } = await import("node:fs/promises");
  const sourcePath = process.argv[2];
  if (!sourcePath) throw new Error("Usage: node archive-markdown.mjs <letter.md|postcard.md|artifact.md>");
  const markdown = await readFile(sourcePath, "utf8");
  const folder = `${path.dirname(sourcePath).replaceAll("\\", "/")}/`;
  const documentImages = (await readdir(path.dirname(sourcePath)))
    .filter((name) => /\.(jpe?g|png|webp|gif)$/i.test(name))
    .sort();
  let attachmentImages = [];
  try {
    attachmentImages = (await readdir(path.join(path.dirname(sourcePath), "attachments")))
      .filter((name) => /^attachment-\d+/i.test(name))
      .sort()
      .map((name) => `attachments/${name}`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  console.log(JSON.stringify(parseArchiveMarkdown(markdown, {
    fileName: sourcePath,
    folder,
    attachmentImages,
    documentImages
  }), null, 2));
}
