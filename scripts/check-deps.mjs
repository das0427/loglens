// npm パッケージが依存の選定基準（REQUIREMENTS.md 6.2）を満たすかを確かめ、
// 最新リリース日・ライセンス・スター数・週間ダウンロード数・アーカイブの有無を一覧にする。
// 使い方: node scripts/check-deps.mjs <パッケージ名...>   基準を満たさないものがあれば exit 1
import { execFileSync } from "node:child_process";

const CUTOFF = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000); // 実行日の1年前
const PERMISSIVE = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD"]);

// SPDX の式を評価する。OR はどれか1つ、AND はすべてが寛容なライセンスなら合格
function spdxOk(expr) {
  const s = expr.trim();
  const split = (str, op) => {
    const parts = [];
    let depth = 0, cur = "";
    for (const tok of str.split(/(\s+|\(|\))/).filter((t) => t !== "")) {
      if (tok === "(") depth++;
      if (tok === ")") depth--;
      if (depth === 0 && tok.trim() === op) { parts.push(cur); cur = ""; } else cur += tok;
    }
    parts.push(cur);
    return parts.map((p) => p.trim()).filter(Boolean);
  };
  const or = split(s, "OR");
  if (or.length > 1) return or.some(spdxOk);
  const and = split(s, "AND");
  if (and.length > 1) return and.every(spdxOk);
  if (s.startsWith("(") && s.endsWith(")")) return spdxOk(s.slice(1, -1));
  return PERMISSIVE.has(s.replace(/\+$/, ""));
}

const pkgs = process.argv.slice(2);

async function j(url, headers = {}) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

function ghRepo(repoField) {
  const url = typeof repoField === "string" ? repoField : repoField?.url;
  if (!url) return null;
  const m = url.match(/github\.com[/:]([^/]+)\/([^/#.]+)/);
  return m ? `${m[1]}/${m[2]}` : null;
}

function gh(repo) {
  try {
    const out = execFileSync("gh", ["api", `repos/${repo}`, "--jq",
      "{stars:.stargazers_count, pushed:.pushed_at, archived:.archived}"], { encoding: "utf8" });
    return JSON.parse(out);
  } catch { return null; }
}

const rows = [];
for (const name of pkgs) {
  try {
    const enc = name.replace("/", "%2F");
    const [abbr, latest, dl] = await Promise.all([
      j(`https://registry.npmjs.org/${enc}`, { Accept: "application/vnd.npm.install-v1+json" }),
      j(`https://registry.npmjs.org/${enc}/latest`),
      j(`https://api.npmjs.org/downloads/point/last-week/${name}`).catch(() => ({ downloads: null })),
    ]);
    // 最新版の公開日（search API の date は、latest タグの版を公開した日）
    const s = await j(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(name)}&size=5`);
    const hit = s.objects.find(o => o.package.name === name);
    const released = hit ? new Date(hit.package.date) : new Date(abbr.modified);
    const repo = ghRepo(latest.repository);
    const g = repo ? gh(repo) : null;
    const lic = typeof latest.license === "string" ? latest.license : latest.license?.type ?? "?";
    rows.push({
      name,
      ver: latest.version,
      released: released.toISOString().slice(0, 10),
      fresh: released >= CUTOFF ? "OK" : "OLD",
      license: lic,
      licOK: spdxOk(lic) ? "OK" : "NG",
      stars: g?.stars ?? "-",
      pushed: g?.pushed?.slice(0, 10) ?? "-",
      archived: g?.archived ? "ARCHIVED" : "",
      weeklyDL: dl.downloads,
      repo: repo ?? "-",
    });
  } catch (e) {
    rows.push({ name, error: String(e.message) });
  }
}
console.table(rows);
const bad = rows.filter((r) => r.error || r.fresh === "OLD" || r.licOK === "NG" || r.archived);
console.log(bad.length ? `基準を満たさないパッケージ: ${bad.map((r) => r.name).join(", ")}` : "すべて基準を満たしています");
process.exitCode = bad.length ? 1 : 0;
