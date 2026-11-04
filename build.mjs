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

function shell({ title, description, depth, body, page }) {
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
${rd("src/css/site.css")}</style>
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
function homePage() {
  const L = linker(0);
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

  const body = `${nav(L, "home")}
<main id="main">
  <section class="hero" aria-labelledby="name" data-reel>
    <div class="hero-stage">
      <div class="hero-side hero-left">
        <p class="hero-sub">${esc(home.role)}. ${esc((home.patch_text || "").replace(/\s*\n\s*/g, " ").replace(/^./, (m) => m.toUpperCase()))}, ${esc(home.felt_label || "CU Boulder")}.</p>
        <a class="btn" href="#work">See the work</a>
      </div>
      <div class="frames">
      ${frames || `<div class="frame is-on">${slot(L, { name: "Hero poster", shape: "tall" })}</div>`}
      </div>
      <div class="hero-side hero-right">
        <p class="status" aria-live="off"><span class="status-time" data-clock>Boulder, Colorado</span><span class="status-what" data-status>Chloe is probably working on something.</span></p>
        <p class="now-showing"><span class="k">Now showing</span> <span data-now>${reel[0] ? esc(label(reel[0].c)) : ""}</span></p>
      </div>
      <h1 id="name" class="monument fit" data-fit="1"><span class="l1">${esc(home.first_name)}</span><span class="l2">${esc(home.last_name)}</span></h1>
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
    title: `${fullName}, ${home.role}`,
    description: `Portfolio of ${fullName}, ${home.role}.`,
    body,
    page: "home",
    depth: 0,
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
write("index.html", homePage());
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
