// Сохраняет таблицу событий в public/data/timeline.json: сайт читает этот файл, а не Google.
// Преобразование строк повторяет ConfigFactory.js из TimelineJS.
// Запуск: npm run data
import { mkdir, writeFile } from "node:fs/promises";

const SHEET =
  "https://docs.google.com/spreadsheets/d/1mNB1OUyZsV59dRhcatl3h0CZpMJFRK2qMRfI9FBTabk/pub?output=csv";
const OUTPUT = new URL("../public/data/timeline.json", import.meta.url);

function parseCSV(text) {
  const rows = [[]];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (char === '"') {
      quoted = true;
    } else if (char === "," || char === "\n") {
      rows.at(-1).push(field);
      field = "";
      if (char === "\n") rows.push([]);
    } else {
      field += char;
    }
  }
  rows.at(-1).push(field);

  const [header, ...records] = rows;
  return records.map((record) =>
    Object.fromEntries(
      header.map((name, i) => [name.trim(), (record[i] ?? "").trim()]),
    ),
  );
}

const number = (value) => value.replace(/[\s,]+/g, "");

function date(year, month, day, time) {
  const result = {
    year: number(year),
    month: number(month),
    day: number(day),
  };
  if (time) {
    const [hour, minute = "", second = ""] = time.split(":");
    Object.assign(result, { hour, minute, second });
  }
  return result;
}

function background(value) {
  if (/^(https?:)?\/\/?/.test(value)) return { url: value };
  return { color: value };
}

function toSlide(row) {
  const slide = {
    media: {
      caption: row["Media Caption"] ?? "",
      credit: row["Media Credit"] ?? "",
      url: row["Media"] ?? "",
      thumbnail: row["Media Thumbnail"] ?? "",
      alt: row["Alt Text"] ?? "",
    },
    text: { headline: row["Headline"] ?? "", text: row["Text"] ?? "" },
    display_date: row["Display Date"] ?? "",
    group: row["Group"] || row["Tag"] || "",
    background: background(row["Background"] ?? ""),
    timelineElementColor: background(row["Timeline Color"] ?? ""),
  };
  if (row["Year"]) {
    slide.start_date = date(
      row["Year"],
      row["Month"],
      row["Day"],
      row["Time"],
    );
  }
  if (row["End Year"]) {
    slide.end_date = date(
      row["End Year"],
      row["End Month"],
      row["End Day"],
      row["End Time"],
    );
  }
  return slide;
}

const response = await fetch(SHEET);
if (!response.ok || !response.headers.get("content-type")?.includes("csv")) {
  throw new Error(`Таблица недоступна: ${response.status}`);
}

const timeline = { events: [], eras: [] };
for (const row of parseCSV((await response.text()).replace(/\r\n?/g, "\n"))) {
  if (Object.values(row).every((value) => !value)) continue;
  const slide = toSlide(row);
  if (row["Type"] === "era") timeline.eras.push(slide);
  else if (row["Type"] === "title" && !timeline.title) timeline.title = slide;
  else timeline.events.push(slide);
}
if (!timeline.events.length) throw new Error("В таблице нет событий");

await mkdir(new URL(".", OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(timeline, null, 2)}\n`);
console.log(
  `Событий: ${timeline.events.length}, эр: ${timeline.eras.length} → public/data/timeline.json`,
);
