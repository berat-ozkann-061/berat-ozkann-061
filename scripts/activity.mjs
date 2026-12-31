// Draws images/activity-*.svg from the public GitHub contribution calendar.
// Usage: GITHUB_TOKEN=... node scripts/activity.mjs   (or: node scripts/activity.mjs data.json)
import { readFileSync, writeFileSync } from "node:fs";

const LOGIN = "berat-ozkann-061";
const WEEKS = 26;
// Share of code in the two projects, measured by GitHub on 31 December 2026.
const LANGUAGES = [["TypeScript", 1681631, "#3178c6"], ["JavaScript", 196362, "#e3c53a"], ["CSS", 133809, "#8957e5"], ["Python", 27247, "#4b8bbe"], ["HTML", 16397, "#e34c26"]];

async function days() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  const query = `{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", { method: "POST", headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` }, body: JSON.stringify({ query }) });
  const body = await res.json();
  if (!body.data?.user) throw new Error(JSON.stringify(body.errors ?? body));
  return body.data.user.contributionsCollection.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => [d.date, d.contributionCount]));
}

const THEMES = {
  dark: { fg: "#f0f6fc", mu: "#9198a1", ln: "#2a313a", top: "#232b35", accent: ["#3ccfbb", "#26907f", "#1a6a5e"] },
  light: { fg: "#1f2328", mu: "#59636e", ln: "#d5dbe1", top: "#e4e8ec", accent: ["#17a898", "#0b8276", "#07635a"] },
};
const FONT = `font-family="-apple-system,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"`;

function draw(weeks, t) {
  const HW = 16.4, HH = 9.4, X0 = 446, Y0 = 84;
  const flat = weeks.flat();
  const total = flat.reduce((a, d) => a + d[1], 0);
  const active = flat.filter((d) => d[1]).length;
  const most = Math.max(1, ...flat.map((d) => d[1]));
  let tiles = "";
  weeks.forEach((week, w) => week.forEach(([date, n]) => {
    const g = new Date(date + "T00:00:00Z").getUTCDay();
    const x = X0 + (w - g + 6) * HW, y = Y0 + (w + g) * HH;
    const h = n ? 14 + 86 * Math.sqrt(n / most) : 0;
    const face = (dy) => `M${x} ${(y - HH + 1 - dy).toFixed(1)}l${HW - 2} ${HH - 1.15}l${-(HW - 2)} ${HH - 1.15}l${-(HW - 2)} ${-(HH - 1.15)}z`;
    const wave = `style="animation-delay:${((w + g) * 0.11).toFixed(2)}s"`;
    if (!n) { tiles += `<path class="t" ${wave} d="${face(0)}"/>`; return; }
    const s = HW - 2, v = HH - 1.15, top = y - h;
    tiles += `<g class="b" style="transform-origin:${x}px ${(y + v).toFixed(1)}px"><title>${date}: ${n}</title><path fill="${t.accent[1]}" d="M${x - s} ${top.toFixed(1)}l${s} ${v}v${h.toFixed(1)}l${-s} ${-v}z"/><path fill="${t.accent[2]}" d="M${x + s} ${top.toFixed(1)}l${-s} ${v}v${h.toFixed(1)}l${s} ${-v}z"/><path fill="${t.accent[0]}" d="${face(h)}"/></g>`;
  }));
  const sum = LANGUAGES.reduce((a, l) => a + l[1], 0);
  const bars = LANGUAGES.map(([name, size, color], i) => {
    const y = 196 + i * 38, share = size / sum;
    return `<text x="0" y="${y}" font-size="17" fill="${t.fg}">${name}</text><text x="330" y="${y}" font-size="17" text-anchor="end" fill="${t.mu}">${(share * 100).toFixed(1)}%</text><rect x="0" y="${y + 9}" width="330" height="6" rx="3" fill="${t.ln}"/><rect class="r" style="animation-delay:${(0.3 + i * 0.12).toFixed(2)}s" x="0" y="${y + 9}" width="${Math.max(6, 330 * share).toFixed(1)}" height="6" rx="3" fill="${color}"/>`;
  }).join("");
  const stat = (x, n, label) => `<text x="${x}" y="58" font-size="52" font-weight="700" fill="${t.fg}">${n}</text><text x="${x}" y="88" font-size="17" fill="${t.mu}">${label}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 400" ${FONT}><title>${total} contributions on ${active} days in the last ${WEEKS} weeks</title><style>.t{fill:${t.top};animation:w 6s ease-in-out infinite}@keyframes w{0%,24%,100%{fill:${t.top}}10%{fill:${t.accent[2]}}}.b{animation:b .9s cubic-bezier(.2,.8,.3,1) .4s backwards}@keyframes b{from{transform:scaleY(0)}}.r{animation:r .9s cubic-bezier(.2,.8,.3,1) backwards}@keyframes r{from{transform:scaleX(0)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>${stat(0, total, total === 1 ? "contribution" : "contributions")}${stat(190, active, active === 1 ? "active day" : "active days")}<text x="0" y="152" font-size="17" font-weight="600" fill="${t.fg}">Code in my two projects</text>${bars}${tiles}<text x="1000" y="28" font-size="17" text-anchor="end" fill="${t.mu}">Last ${WEEKS} weeks</text></svg>\n`;
}

const weeks = (await days()).slice(-WEEKS);
for (const [name, theme] of Object.entries(THEMES)) writeFileSync(new URL(`../images/activity-${name}.svg`, import.meta.url), draw(weeks, theme));
