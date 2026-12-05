// ============================================================
// Monthly monitor for the homepage.
//   1) new arXiv papers by Yiding Ma that are not on the page yet
//   2) open-source status of every paper: code repository, stars, forks, last push
//
// usage: node scripts/monitor.mjs
// output: reports/<date>.md (plus reports/latest.json for month-to-month deltas) and a summary on stdout.
// Zero dependencies, Node.js 18+.
// ============================================================
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ME = "yiding ma";
const ARXIV_AUTHOR_QUERY = 'au:"Yiding Ma"';
const LAB_ORG = "tsinghua-fib-lab";
const GITHUB_USER = "Myd-tech";
const VENUE_HINT =
  /\b(accept(ed|ance)?|camera[- ]ready|to appear|published|neurips|icml|iclr|cvpr|iccv|eccv|aaai|ijcai|kdd|corl|rss|icra|iros|ral|tpami|tmlr)\b/i;

// ---------- helpers ----------
const norm = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
const strip = (s) =>
  (s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const squash = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const shortName = (title) => (title.split(":")[0] || title).trim();
// key used to match a paper with a repository name: "WorldArena 2.0" -> "worldarena"
const matchKey = (title) => squash(shortName(title).replace(/\s*\d+(\.\d+)*\s*$/, ""));
// owner/name pairs from any text that mentions github.com (trailing punctuation is dropped)
const repoNames = (text) =>
  [
    ...new Set(
      [...(text || "").matchAll(/github\.com\/([\w.-]+\/[\w.-]+)/g)].map((r) =>
        r[1].replace(/[.,;:)]+$/, "").toLowerCase(),
      ),
    ),
  ];
const getJson = async (url, headers = {}) => {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  return { status: res.status, data: await res.json().catch(() => null) };
};

// ---------- 1. what the homepage currently lists (index.html is the source of truth) ----------
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const papers = [...html.matchAll(/<article class="pub">([\s\S]*?)<\/article>/g)].map((match) => {
  const body = match[1];
  return {
    arxivId: (body.match(/arxiv\.org\/abs\/(\d{4}\.\d{4,5})/) || [])[1] || "",
    title: strip((body.match(/<h3 class="pub-title">([\s\S]*?)<\/h3>/) || [])[1]),
    venue: strip((body.match(/<p class="pub-venue">([\s\S]*?)<\/p>/) || [])[1]),
    authors: strip((body.match(/<p class="pub-authors">([\s\S]*?)<\/p>/) || [])[1])
      .split(/\s*,\s*/)
      .map(norm)
      .filter(Boolean),
    repos: repoNames(body),
    repoCandidates: [],
    arxiv: null,
  };
});
const knownIds = new Set(papers.map((p) => p.arxivId).filter(Boolean));
const knownRepos = new Set(papers.flatMap((p) => p.repos));
const knownCoauthors = new Set(papers.flatMap((p) => p.authors).filter((a) => a !== ME));

// ---------- 2. arXiv: everything listed under the author name ----------
const field = (entry, tag) => {
  const start = entry.indexOf("<" + tag);
  if (start < 0) return "";
  const open = entry.indexOf(">", start) + 1;
  const end = entry.indexOf("</" + tag + ">", open);
  return end < 0 ? "" : entry.slice(open, end);
};
const arxivUrl =
  "https://export.arxiv.org/api/query?search_query=" +
  encodeURIComponent(ARXIV_AUTHOR_QUERY) +
  "&sortBy=submittedDate&sortOrder=descending&max_results=50";
const notes = [];
let arxiv = [];
try {
  const text = await (await fetch(arxivUrl, { signal: AbortSignal.timeout(30000) })).text();
  arxiv = text.split("<entry>").slice(1).map((entry) => ({
    arxivId: field(entry, "id").replace(/^https?:\/\/arxiv\.org\/abs\//, "").replace(/v\d+$/, ""),
    title: norm(field(entry, "title")),
    published: field(entry, "published").slice(0, 10),
    authors: [...entry.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => norm(m[1])),
    comment: norm(field(entry, "arxiv:comment")),
    abstract: norm(field(entry, "summary")),
  }));
} catch (error) {
  notes.push(`arXiv 查询失败: ${error.message}`);
}
for (const paper of arxiv) {
  const shared = paper.authors.filter((a) => knownCoauthors.has(a));
  // A paper counts as mine when it lists the exact name and shares at least one known co-author (avoids other people with the same name).
  paper.isMine = paper.authors.includes(ME) && (knownCoauthors.size === 0 || shared.length > 0);
  paper.shared = shared;
  paper.onPage = knownIds.has(paper.arxivId);
  paper.repoLinks = repoNames(paper.abstract + " " + paper.comment);
  paper.venueHint = VENUE_HINT.test(paper.comment) ? paper.comment : "";
}
for (const paper of papers) paper.arxiv = arxiv.find((p) => p.arxivId === paper.arxivId) || null;
const newPapers = arxiv.filter((p) => p.isMine && !p.onPage);

// ---------- 3. GitHub: open-source status ----------
const githubToken = (() => {
  // Reuse the login stored by Git Credential Manager; the token stays inside this process and is never printed.
  const fill = spawnSync("git", ["credential", "fill"], {
    input: "protocol=https\nhost=github.com\n\n",
    env: { ...process.env, GCM_INTERACTIVE: "never" },
    encoding: "utf8",
  });
  const line = (fill.stdout || "").split(/\r?\n/).find((l) => l.startsWith("password="));
  return line ? line.slice("password=".length) : "";
})();
const ghHeaders = {
  Accept: "application/vnd.github+json",
  "User-Agent": "homepage-monitor",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(githubToken ? { Authorization: "Bearer " + githubToken } : {}),
};
notes.push(githubToken ? "GitHub API: 已认证（限额更高）" : "GitHub API: 未认证（共享 IP 时可能触发限额）");

const repos = new Map();
const addRepo = (r) => {
  if (!r || !r.full_name) return;
  repos.set(r.full_name.toLowerCase(), {
    full: r.full_name,
    url: r.html_url,
    stars: r.stargazers_count,
    forks: r.forks_count,
    pushed: (r.pushed_at || "").slice(0, 10),
    archived: !!r.archived,
    fork: !!r.fork,
    description: r.description || "",
  });
};
for (const [label, listPath] of [
  ["实验室组织", `/orgs/${LAB_ORG}/repos?per_page=100&sort=updated`],
  ["个人账号", `/users/${GITHUB_USER}/repos?per_page=100&sort=updated&type=owner`],
]) {
  try {
    const { status, data } = await getJson("https://api.github.com" + listPath, ghHeaders);
    if (Array.isArray(data)) data.forEach(addRepo);
    else notes.push(`GitHub ${label}仓库列表读取失败: HTTP ${status} ${(data && data.message) || ""}`.trim());
  } catch (error) {
    notes.push(`GitHub ${label}仓库列表读取失败: ${error.message}`);
  }
}
for (const full of knownRepos) {
  if (repos.has(full)) continue;
  try {
    const { status, data } = await getJson(`https://api.github.com/repos/${full}`, ghHeaders);
    if (data && data.full_name) addRepo(data);
    else notes.push(`GitHub 仓库 ${full} 读取失败: HTTP ${status} ${(data && data.message) || ""}`.trim());
  } catch (error) {
    notes.push(`GitHub 仓库 ${full} 读取失败: ${error.message}`);
  }
}
// Papers without a code link: look for a repository by name, or by links given in the abstract.
for (const paper of papers) {
  if (paper.repos.length) continue;
  const candidates = new Set(paper.arxiv ? paper.arxiv.repoLinks : []);
  const key = matchKey(paper.title);
  if (key.length >= 5) {
    for (const info of repos.values()) {
      const name = squash(info.full.split("/")[1]);
      // exact name, or a repository whose name starts with the paper name; forks are skipped
      if (!info.fork && name.length >= 5 && (name === key || name.startsWith(key))) candidates.add(info.full);
    }
  }
  paper.repoCandidates = [...candidates];
}

// ---------- 4. compare with the previous check ----------
const reportDir = path.join(ROOT, "reports");
fs.mkdirSync(reportDir, { recursive: true });
let previous = null;
try {
  previous = JSON.parse(fs.readFileSync(path.join(reportDir, "latest.json"), "utf8"));
} catch {
  /* first run */
}
const starsDelta = (full) => {
  const before = previous && previous.repos && previous.repos[full];
  const now = repos.get(full);
  return before && now && typeof before.stars === "number" ? now.stars - before.stars : null;
};
const lastCheck = previous && previous.date ? previous.date : "（首次检查）";

// ---------- 5. report ----------
const attention = [];
for (const p of newPapers) {
  attention.push(`[新论文] ${p.title} (arXiv:${p.arxivId}, ${p.published})，主页上还没有`);
}
for (const paper of papers) {
  for (const candidate of paper.repoCandidates) {
    attention.push(`[代码仓库?] ${shortName(paper.title)} 可能已有代码: https://github.com/${candidate}（主页上还没有链接）`);
  }
  if (/arxiv preprint/i.test(paper.venue) && paper.arxiv && paper.arxiv.venueHint) {
    attention.push(`[发表信息] ${shortName(paper.title)} 在主页上还是 arXiv preprint，但 arXiv 备注写着: "${paper.arxiv.venueHint}"`);
  }
}
for (const paper of papers) {
  if (!paper.arxivId) attention.push(`[缺少 arXiv 链接] ${shortName(paper.title)}`);
}

const today = new Date();
const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const fmtDelta = (d) => (d === null ? "—" : d === 0 ? "0" : d > 0 ? `+${d}` : `${d}`);

const openSourceRows = [];
for (const paper of papers) {
  const name = shortName(paper.title);
  if (!paper.repos.length) {
    const hint = paper.repoCandidates.length ? `疑似: ${paper.repoCandidates.map((c) => "https://github.com/" + c).join(", ")}` : "未找到";
    openSourceRows.push(`| ${name} | — | — | — | — | ${hint} |`);
    continue;
  }
  for (const full of paper.repos) {
    const info = repos.get(full);
    if (!info) {
      openSourceRows.push(`| ${name} | ${full} | ? | — | ? | 读取失败 |`);
      continue;
    }
    openSourceRows.push(
      `| ${name} | [${info.full}](${info.url}) | ${info.stars} | ${fmtDelta(starsDelta(full))} | ${info.forks} | ${info.pushed} |`,
    );
  }
}

const arxivRows = arxiv.map(
  (p) => `| ${p.published} | ${p.title} | ${p.onPage ? "是" : p.isMine ? "<b>否</b>" : "重名，忽略"} | ${p.comment || ""} |`,
);

const report = [
  `# 主页巡检报告 ${stamp}`,
  "",
  `- 上次检查: ${lastCheck}`,
  `- 主页上的论文: ${papers.length} 篇；arXiv 上匹配到的论文: ${arxiv.filter((p) => p.isMine).length} 篇，其中不在主页上的: ${newPapers.length} 篇`,
  `- 说明: ${notes.join("；") || "无"}`,
  "",
  "## 需要关注",
  "",
  ...(attention.length ? attention.map((a) => `- ${a}`) : ["- 没有需要处理的变化"]),
  "",
  "## 开源状态",
  "",
  "| 论文 | 仓库 | Stars | 较上次 | Forks | 最近推送 / 备注 |",
  "|---|---|---:|---:|---:|---|",
  ...openSourceRows,
  "",
  "## arXiv 论文清单",
  "",
  "| 日期 | 标题 | 在主页上 | arXiv 备注 |",
  "|---|---|---|---|",
  ...arxivRows,
  "",
];
const reportPath = path.join(reportDir, `${stamp}.md`);
fs.writeFileSync(reportPath, report.join("\n"));
fs.writeFileSync(
  path.join(reportDir, "latest.json"),
  JSON.stringify(
    {
      date: stamp,
      repos: Object.fromEntries([...repos].map(([full, info]) => [full, { stars: info.stars, forks: info.forks }])),
    },
    null,
    2,
  ),
);

console.log(`巡检时间: ${stamp}（上次: ${lastCheck}）`);
console.log(`主页论文: ${papers.length} 篇 | arXiv 匹配: ${arxiv.filter((p) => p.isMine).length} 篇 | 新论文: ${newPapers.length}`);
console.log(`需要关注: ${attention.length} 项`);
attention.forEach((a) => console.log("  - " + a));
console.log("开源状态:");
openSourceRows.forEach((r) => console.log("  " + r));
if (notes.length) console.log(`说明: ${notes.join("；")}`);
console.log(`报告已写入: reports/${stamp}.md`);
