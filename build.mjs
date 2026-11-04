// Builds the site from /content and /src into /dist.  Run: node build.mjs
// No packages needed. Netlify runs this automatically each time you save in the dashboard.
// Version 7 ("the name as a monument"). Same content files and dashboard as before.
import fs from "node:fs";
import path from "node:path";

const root = path.dirname(new URL(import.meta.url).pathname);
const rd = (p) => fs.readFileSync(path.join(root, p), "utf8");
const json = (p) => JSON.parse(rd(p));
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");


// field colours for each accent choice in the dashboard; ink is the text colour that reads on it
const ACCENTS = {
  orange: { field: "#E4824F", ink: "#2E1F17" },
  olive: { field: "#9BA544", ink: "#2E1F17" },
  pink: { field: "#EA94A8", ink: "#2E1F17" },
  brown: { field: "#5A3F30", ink: "#F3EAD6" },
  butter: { field: "#F2E3B5", ink: "#2E1F17" },
};

// ---------- content ----------
const home = json("content/home.json");
const about = json("content/about.json");
const campaigns = fs
  .readdirSync(path.join(root, "content/campaigns"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => ({ slug: f.replace(/\.json$/, ""), ...json("content/campaigns/" + f) }))
  .sort((a, b) => (a.order || 99) - (b.order || 99));

const fullName = `${home.first_name} ${home.last_name}`;
const label = (c) => c.tab_label || c.title.replace(/\n/g, " ");
const bigTitle = (c) => (c.title.replace(/\n/g, " ") + (c.badge ? " " + c.badge : "")).trim();

// every link and picture is written relative to the page, so the site works from any address
function linker(depth) {
  const up = depth ? "../".repeat(depth) : "./";
  const page = (slug) => (slug ? `${up}${slug}/` : up);
  const file = (p) => {
    if (!p) return "";
    if (/^https?:/.test(p)) return p;
    return up + p.replace(/^\//, "");
  };
  return { page, file };
}

const isVideo = (p) => /\.(mp4|webm|mov)$/i.test(p || "");
const RATIO = { wide: "3/2", tall: "2/3", square: "1/1", large: "2/3", strip: "2/3", landscape: "4/3" };

// a picture slot: the uploaded picture, or a clearly labeled placeholder
function slot(L, { image, alt, name, shape, note, eager }) {
  if (image) {
    return isVideo(image)
      ? `<video src="${L.file(image)}" controls playsinline preload="metadata" aria-label="${esc(alt || name)}"></video>`
      : `<img src="${L.file(image)}" alt="${esc(alt || name)}"${eager ? "" : ' loading="lazy"'} decoding="async">`;
  }
  return `<div class="ph" role="img" aria-label="Placeholder for ${esc(name)}" style="--r:${RATIO[shape] || "3/2"}"><span><b>${esc(name)}</b> ${esc(note || "placeholder: upload this in the dashboard")}</span></div>`;
}

function nav(L, current) {
  const items = [
    { href: L.page("work"), text: "Work", key: "work" },
    ...campaigns.map((c) => ({ href: L.page(c.slug), text: label(c), key: c.slug })),
    { href: L.page("about"), text: "About me", key: "about" },
    { href: L.page("about") + "#contact", text: "Contact", key: "contact" },
  ];
  return `<header class="bar">
  <a class="mark" href="${L.page("")}"${current === "home" ? ' aria-current="page"' : ""}>${esc(fullName)}</a>
  <nav aria-label="Main">
    ${items.map((i) => `<a href="${i.href}"${i.key === current ? ' aria-current="page"' : ""}>${esc(i.text)}</a>`).join("\n    ")}
  </nav>
</header>`;
}

function contactBlock(L) {
  const email = about.email;
  const others = (about.other_links || []).map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join("\n      ");
  const resume = about.resume
    ? `<a class="btn btn-light" href="${L.file(about.resume)}" download>Download résumé</a>`
    : `<span class="btn btn-light is-empty">Résumé coming soon</span>`;
  return `<section class="contact" id="contact" aria-labelledby="h-contact">
  <h2 id="h-contact" class="contact-note" data-rise>Hiring, collaborating, or just want to talk about The Shining? Write.</h2>
  ${
    email
      ? `<a class="email fit" data-fit="1" href="mailto:${esc(email)}" data-rise><span>${esc(email.replace("@", "@​"))}</span></a>`
      : `<p class="email ph-text">[placeholder: your email]</p>`
  }
  <div class="contact-foot" data-rise>
    <p>${esc(home.felt_label || "CU Boulder")} · ${esc(home.role)}</p>
    <p class="links">
      ${about.linkedin ? `<a href="${esc(about.linkedin)}">LinkedIn</a>` : ""}
      ${others}
      ${resume}
    </p>
  </div>
</section>`;
}

function footer(L) {
  return `<footer class="foot">
  <div class="foot-cols">
    <div><p class="k">Work</p>${campaigns.map((c) => `<a href="${L.page(c.slug)}">${esc(label(c))}</a>`).join("")}</div>
    <div><p class="k">More</p><a href="${L.page("about")}">About me</a><a href="${L.page("about")}#contact">Contact</a></div>
    <div><p class="k">Elsewhere</p>${about.linkedin ? `<a href="${esc(about.linkedin)}">LinkedIn</a>` : ""}${about.email ? `<a href="mailto:${esc(about.email)}">Email</a>` : ""}</div>
    <div><p class="k">Based at</p><p>${esc(home.felt_label || "CU Boulder")}</p></div>
  </div>
  <p class="foot-word fit" data-fit="1" aria-hidden="true"><span>${esc(fullName)}</span></p>
  <p class="legal">© ${new Date().getFullYear()} ${esc(fullName)}. All work shown is student work.</p>
</footer>`;
}

function shell({ title, description, depth, body, page, extraCss = "" }) {
  return `<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#F1E6CB">
<link rel="preload" href="${linker(depth).file("fonts/tiktok-sans-latin-wdth-normal.woff2")}" as="font" type="font/woff2" crossorigin>
<style>@font-face{font-family:"TikTok Sans";font-style:normal;font-display:swap;font-weight:300 900;font-stretch:75% 150%;src:url("${linker(depth).file("fonts/tiktok-sans-latin-wdth-normal.woff2")}") format("woff2-variations")}
${rd("src/css/site.css")}${extraCss}</style>
</head>
<body class="page-${page}">
<a class="skip" href="#main">Skip to content</a>
${body}
<script>${rd("src/js/site.js")}</script>
</body>
</html>
`;
}

// ---------- HOME ----------
function workPage() {
  const L = linker(1);
  // the hero reel: the first tall poster(s) of each campaign, taking turns
  const pools = campaigns.map((c) =>
    (c.posters || [])
      .filter((p) => p.image && !isVideo(p.image) && ["tall", "large"].includes(p.shape))
      .map((p) => ({ ...p, c }))
  );
  const reel = [];
  for (let i = 0; reel.length < 4 && i < 6; i++) pools.forEach((pool) => pool[i] && reel.length < 4 && reel.push(pool[i]));
  const frames = reel
    .map(
      (p, i) => `<a class="frame${i === 0 ? " is-on" : ""}" href="${L.page(p.c.slug)}" data-field="${(ACCENTS[p.c.accent] || ACCENTS.orange).field}" data-label="${esc(label(p.c))}">
        <img src="${L.file(p.image)}" alt="${esc(p.alt || label(p.c) + " poster")}"${i ? ' loading="lazy"' : ""} decoding="async">
      </a>`
    )
    .join("\n      ");

  const work = campaigns
    .map((c, i) => {
      const pic = c.billboard || c.concept_board || (c.posters && c.posters[0] && c.posters[0].image);
      return `<article class="proj proj-${i % 3}" data-rise>
      <p class="proj-name">${esc(label(c))}</p>
      <a class="proj-pic" href="${L.page(c.slug)}" style="--field:${(ACCENTS[c.accent] || ACCENTS.orange).field}" aria-label="Open ${esc(label(c))}">
        ${slot(L, { image: pic, alt: `${label(c)} billboard`, name: label(c), shape: "wide" })}
      </a>
      <p class="proj-line"><a href="${L.page(c.slug)}">${esc(c.line)} <span aria-hidden="true">→</span></a></p>
    </article>`;
    })
    .join("\n    ");

  const bioFirst = (about.bio || "").split(/(?<=[.!?])\s+/).slice(0, 1).join(" ");

  const body = `${nav(L, "work")}
<main id="main">
  <section class="hero" aria-labelledby="name" data-reel>
    <div class="hero-stage">
      <div class="hero-side hero-left">
        <p class="hero-sub">${["No", "One", "Two", "Three", "Four", "Five", "Six"][campaigns.length] || campaigns.length} campaign${campaigns.length === 1 ? "" : "s"} so far: ${campaigns.map((c) => esc(label(c))).join(" and ")}. Scroll and they take turns.</p>
        <a class="btn" href="#work">Jump to the list</a>
      </div>
      <div class="frames">
      ${frames || `<div class="frame is-on">${slot(L, { name: "Hero poster", shape: "tall" })}</div>`}
      </div>
      <div class="hero-side hero-right">
        <p class="now-showing"><span class="k">Now showing</span> <span data-now>${reel[0] ? esc(label(reel[0].c)) : ""}</span></p>
      </div>
      <h1 id="name" class="monument fit" data-fit="1"><span class="l1">Selected work</span></h1>
    </div>
  </section>

  <section class="work" id="work" aria-labelledby="h-work">
    <h2 id="h-work" class="sec-head" data-rise>Work</h2>
    ${work}
    <p class="remark" data-rise>${campaigns.length === 1 ? "One campaign so far." : campaigns.length + " campaigns so far."}<br>More are in the works.</p>
  </section>

  <section class="intro" aria-labelledby="h-intro">
    <figure class="intro-pic" data-rise>${slot(L, { image: about.portrait || home.photo, alt: about.portrait_alt || "Portrait of Chloe", name: "Portrait", shape: "tall" })}</figure>
    <div class="intro-text" data-rise>
      <h2 id="h-intro" class="sec-head">${esc(about.bio_heading || "Hi!")}</h2>
      <p class="statement">${esc(bioFirst)}</p>
      <a class="btn" href="${L.page("about")}">More about me</a>
    </div>
  </section>

  ${contactBlock(L)}
</main>
${footer(L)}`;
  return shell({
    title: `Work | ${fullName}`,
    description: `Selected work by ${fullName}, ${home.role}.`,
    body,
    page: "work",
    depth: 1,
  });
}

// ---------- LANDING (the cover: no work on it) ----------
function spiral() {
  let d = "";
  for (let a = 0; a <= Math.PI * 6.5; a += 0.3) {
    const r = 3 + a * 2.6 + Math.sin(a * 3) * 0.6;
    d += (d ? " L" : "M") + (50 + r * Math.cos(a)).toFixed(1) + " " + (50 + r * Math.sin(a)).toFixed(1);
  }
  return d;
}
const letters = (word, start) =>
  [...word].map((ch, i) => `<span class="ltr" style="--i:${start + i}">${esc(ch)}</span>`).join("");

function landingPage() {
  const L = linker(0);
  const first = esc(home.first_name), last = esc(home.last_name);
  const body = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <filter id="hand" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</svg>
<canvas class="sketch" aria-hidden="true"></canvas>

<header class="cover-top">
  <p class="status" aria-live="off"><span class="status-time" data-clock>Boulder, Colorado.</span> <span class="status-what" data-status>Chloe is probably working on something.</span></p>
  <nav aria-label="Main">
    <a href="${L.page("work")}">Work</a>
    <a href="${L.page("about")}">About me</a>
    <a href="${L.page("about")}#contact">Contact</a>
  </nav>
</header>

<main id="main" class="cover">
  <h1 class="cover-name fit" data-fit="1" aria-label="${first} ${last}"><span class="l1" aria-hidden="true">${letters(home.first_name, 0)}</span><span class="l2" aria-hidden="true">${letters(home.last_name, home.first_name.length)}</span></h1>

  <div class="role">
    <p class="role-text">${esc(home.role)}</p>
    <svg class="doodle d-ring" viewBox="0 0 400 130" aria-hidden="true"><path class="draw" pathLength="1" d="M18 62 C12 22 170 8 280 16 C372 24 396 70 344 98 C268 132 70 128 26 96 C2 78 30 34 130 22 C190 15 250 14 300 22"/></svg>
    <svg class="doodle d-pencil" viewBox="0 0 200 60" aria-hidden="true">
      <g class="pencil">
        <path d="M8 20 L22 20 L22 40 L8 40 Z" class="f-pink"/>
        <path d="M22 20 L40 20 L40 40 L22 40 Z" class="f-olive"/>
        <path d="M40 20 L150 20 L176 30 L150 40 L40 40 Z" class="f-butter"/>
        <path d="M150 20 L176 30 L150 40" class="line"/>
        <path d="M166 26 L176 30 L166 34 Z" class="f-ink"/>
        <path d="M40 30 L150 30" class="line thin"/>
      </g>
    </svg>
  </div>

  <p class="cover-sub">${esc((home.patch_text || "").replace(/\s*\n\s*/g, " ").replace(/^./, (m) => m.toUpperCase()))}, ${esc(home.felt_label || "CU Boulder")}.</p>

  <div class="enter-wrap">
    <svg class="doodle d-arrow" viewBox="0 0 200 90" aria-hidden="true"><path class="draw" pathLength="1" d="M8 70 C40 20 90 80 130 40 C150 22 168 30 186 44"/><path class="draw late" pathLength="1" d="M166 30 L188 46 L164 58"/></svg>
    <a class="enter" href="${L.page("work")}"><span>${esc((home.enter_text || "Enter the portfolio").replace(/[\[\]]/g, ""))}</span> <span aria-hidden="true">→</span></a>
  </div>

  <!-- drawings -->
  <svg class="doodle d-eye" viewBox="0 0 120 80" aria-hidden="true">
    <g class="lid"><path class="draw" pathLength="1" d="M6 42 C30 8 90 8 114 42 C90 74 30 74 6 42 Z"/>
    <g class="iris"><circle cx="60" cy="42" r="15" class="f-butter line"/><circle cx="60" cy="42" r="7" class="f-ink"/><circle cx="64" cy="38" r="2.4" class="f-cream"/></g></g>
    <path class="draw late" pathLength="1" d="M30 18 L24 6 M48 12 L46 0 M68 12 L72 0 M88 18 L96 6"/>
  </svg>

  <svg class="doodle d-dog" viewBox="0 0 170 150" aria-hidden="true">
    <g class="tail"><path class="draw" pathLength="1" d="M110 116 C128 112 138 96 134 80"/></g>
    <path class="draw f-cream" pathLength="1" d="M54 64 C40 82 38 112 46 130 L112 130 C120 108 114 84 96 68"/>
    <path class="draw f-cream" pathLength="1" d="M42 42 C42 24 64 14 80 22 C92 28 96 42 90 52 C100 52 104 58 100 64 C94 70 84 66 80 62 C70 70 52 68 44 58 C40 54 40 48 42 42 Z"/>
    <path class="draw f-pink" pathLength="1" d="M50 28 C36 30 30 48 38 62 C46 54 50 44 56 34"/>
    <circle cx="100" cy="56" r="3.4" class="f-ink"/>
    <circle cx="70" cy="38" r="2.6" class="f-ink"/>
    <path class="draw late" pathLength="1" d="M72 100 L74 130 M88 102 L90 130"/>
    <g class="bubble"><path class="draw late" pathLength="1" d="M116 18 C116 6 160 6 160 20 C160 34 130 34 124 32 L112 42 L116 30 C114 26 116 22 116 18 Z"/><text x="138" y="25" text-anchor="middle">hi.</text></g>
  </svg>

  <svg class="doodle d-cam" viewBox="0 0 150 115" aria-hidden="true">
    <g class="cam">
      <path class="draw f-cream" pathLength="1" d="M44 36 L52 21 L88 21 L96 36"/>
      <path class="draw f-orange" pathLength="1" d="M14 36 L126 36 C130 36 132 38 132 42 L132 98 C132 102 130 104 126 104 L14 104 C10 104 8 102 8 98 L8 42 C8 38 10 36 14 36 Z"/>
      <circle cx="70" cy="70" r="24" class="f-cream"/>
      <circle cx="70" cy="70" r="13" class="f-ink"/>
      <circle cx="75" cy="65" r="3.5" class="f-cream"/>
      <path class="f-butter" d="M104 44 L121 44 L121 54 L104 54 Z"/>
      <path class="draw late" pathLength="1" d="M18 28 L32 28"/>
    </g>
    <g class="flash"><path d="M128 20 L142 6 M134 32 L149 28 M118 12 L119 -2"/></g>
  </svg>
  <svg class="doodle d-spiral" viewBox="0 0 100 100" aria-hidden="true"><path class="draw" pathLength="1" d="${spiral()}"/></svg>
  <svg class="doodle d-star s1" viewBox="0 0 40 40" aria-hidden="true"><path class="f-orange line" d="M20 2 C22 14 26 18 38 20 C26 22 22 26 20 38 C18 26 14 22 2 20 C14 18 18 14 20 2 Z"/></svg>
  <svg class="doodle d-star s2" viewBox="0 0 40 40" aria-hidden="true"><path class="f-olive line" d="M20 2 C22 14 26 18 38 20 C26 22 22 26 20 38 C18 26 14 22 2 20 C14 18 18 14 20 2 Z"/></svg>
  <svg class="doodle d-star s3" viewBox="0 0 40 40" aria-hidden="true"><path class="f-pink line" d="M20 2 C22 14 26 18 38 20 C26 22 22 26 20 38 C18 26 14 22 2 20 C14 18 18 14 20 2 Z"/></svg>
  <svg class="doodle d-squig" viewBox="0 0 220 30" aria-hidden="true"><path class="draw" pathLength="1" d="M4 18 q12 -14 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0"/></svg>

  <p class="hint" aria-hidden="true">Go ahead, art direct this page. Click and drag to draw.</p>
</main>`;
  return shell({
    title: `${fullName}, ${home.role}`,
    description: `Portfolio of ${fullName}, ${home.role}.`,
    body,
    page: "landing",
    depth: 0,
    extraCss: rd("src/css/landing.css"),
  });
}

// ---------- CAMPAIGN ----------
function campaignPage(c, idx) {
  const L = linker(1);
  const hidden = new Set(c.hidden_sections || []);
  const acc = ACCENTS[c.accent] || ACCENTS.orange;
  const name = label(c);
  const next = campaigns[idx + 1];
  const nextAcc = next ? ACCENTS[next.accent] || ACCENTS.orange : ACCENTS.pink;

  const fig = (item, i, kind) =>
    `<figure class="piece piece-${i % 4} shape-${esc(item.shape || "wide")}" data-rise>${slot(L, {
      image: item.image,
      alt: item.alt,
      name: item.caption || `${kind} ${i + 1}`,
      shape: item.shape,
    })}${item.caption ? `<figcaption>${esc(item.caption)}</figcaption>` : ""}</figure>`;

  const sections = [];
  if (!hidden.has("posters") && (c.posters || []).length)
    sections.push(`<section class="block" aria-labelledby="h-posters">
    <h2 id="h-posters" class="sec-head" data-rise>Posters</h2>
    <div class="pieces">
      ${c.posters.map((p, i) => fig(p, i, "Poster")).join("\n      ")}
    </div>
  </section>`);
  if (!hidden.has("billboard"))
    sections.push(`<section class="block block-field" aria-labelledby="h-billboard" style="--field:${acc.field};--field-ink:${acc.ink}">
    <h2 id="h-billboard" class="sec-head" data-rise>Billboard</h2>
    <figure class="billboard" data-rise>${slot(L, { image: c.billboard, alt: `${name} billboard`, name: "Billboard", shape: "wide", note: "placeholder: your billboard image" })}</figure>
  </section>`);
  if (!hidden.has("activations") && (c.activations || []).length)
    sections.push(`<section class="block" aria-labelledby="h-act">
    <h2 id="h-act" class="sec-head" data-rise>Activation + stunt</h2>
    <div class="pieces pieces-act">
      ${c.activations.map((a, i) => fig(a, i, "Activation")).join("\n      ")}
    </div>
  </section>`);

  const body = `${nav(L, c.slug)}
<main id="main">
  <section class="c-hero" aria-labelledby="title" style="--field:${acc.field};--field-ink:${acc.ink}">
    <h1 id="title" class="monument fit" data-fit="1"><span>${esc(bigTitle(c))}</span></h1>
    <p class="c-line" data-rise>${esc(c.line)}</p>
    ${c.sub ? `<p class="c-sub" data-rise>${esc(c.sub)}</p>` : ""}
    ${
      hidden.has("concept_board")
        ? ""
        : `<figure class="board" data-rise>${slot(L, { image: c.concept_board, alt: `${name} concept board`, name: "Concept board", shape: "wide", note: "placeholder: your concept board image", eager: true })}<figcaption>Concept board</figcaption></figure>`
    }
  </section>

  ${sections.join("\n\n  ")}

  <nav class="next" aria-label="Next page" style="--field:${nextAcc.field};--field-ink:${nextAcc.ink}">
    <p class="k">Next up</p>
    <a class="next-link fit" data-fit="1" href="${next ? L.page(next.slug) : L.page("about")}"><span>${esc(next ? bigTitle(next) : "About me")} →</span></a>
  </nav>
</main>
${footer(L)}`;
  return shell({
    title: `${name} | ${fullName}`,
    description: `${name}: ${c.line}`,
    body,
    page: "campaign",
    depth: 1,
  });
}

// ---------- ABOUT ----------
const twoLines = (t) => {
  const w = String(t).trim().split(/\s+/);
  if (w.length < 2) return `<span>${esc(t)}</span>`;
  return `<span>${esc(w.slice(0, -1).join(" "))}</span><span>${esc(w[w.length - 1])}</span>`;
};
function aboutPage() {
  const L = linker(1);
  const paras = (about.bio || "")
    .split(/\n\s*\n/)
    .map((p) => `<p>${esc(p.trim())}</p>`)
    .join("\n      ");
  const photos = (about.photos || [])
    .map(
      (p, i) =>
        `<figure class="pass pass-${i % 2}" data-rise>${slot(L, { image: p.image, alt: p.alt || p.caption || `Photo ${i + 1}`, name: `Photo ${i + 1}`, shape: "tall", note: "placeholder: add a photo in the dashboard" })}${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>`
    )
    .join("\n      ");

  const body = `${nav(L, "about")}
<main id="main">
  <section class="a-hero" aria-labelledby="title">
    <div class="a-pin">
      <h1 id="title" class="a-title fit" data-fit="1">${twoLines(about.bio_heading || about.title || "Hi!")}</h1>
      <p class="a-sub" data-rise>${esc(home.role)} · ${esc((about.sub || "").replace(/\s*\n\s*/g, ", "))}</p>
    </div>
    <div class="passes">
      ${photos}
    </div>
  </section>

  <section class="profile" aria-labelledby="h-profile">
    <figure class="profile-pic" data-rise>${slot(L, { image: about.portrait, alt: about.portrait_alt, name: "Portrait", shape: "tall", note: "placeholder: your photo" })}</figure>
    <div class="profile-text">
      <h2 id="h-profile" class="sec-head" data-rise>${esc(about.line || fullName)}</h2>
      <p class="profile-sub" data-rise>${esc((about.sub || "").replace(/\s*\n\s*/g, ", "))}</p>
      ${paras.replace(/<p>/g, "<p data-rise>")}
    </div>
  </section>

  ${contactBlock(L)}
</main>
${footer(L)}`;
  return shell({
    title: `About me | ${fullName}`,
    description: `About ${fullName}.`,
    body,
    page: "about",
    depth: 1,
  });
}

// ---------- write ----------
const write = (rel, data) => {
  const p = path.join(dist, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
};
write("index.html", landingPage());
write("work/index.html", workPage());
campaigns.forEach((c, i) => write(`${c.slug}/index.html`, campaignPage(c, i)));
write("about/index.html", aboutPage());
write(
  "404.html",
  shell({
    title: "Page not found",
    description: "",
    body: `<main id="main" class="lost"><h1 class="monument fit" data-fit="1"><span>Lost.</span></h1><p><a class="btn" href="/">Back to the start</a></p></main>`,
    page: "lost",
    depth: 0,
  })
);

// uploads + dashboard
const copyDir = (from, to) => fs.existsSync(from) && fs.cpSync(from, to, { recursive: true });
copyDir(path.join(root, "src/uploads"), path.join(dist, "uploads"));
copyDir(path.join(root, "src/fonts"), path.join(dist, "fonts"));
copyDir(path.join(root, "admin"), path.join(dist, "admin"));
write("_headers", "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n");
console.log("Built", 2 + campaigns.length, "pages into dist/");
