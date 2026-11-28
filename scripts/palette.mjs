// LogLens のカラートークンを OKLCH で定義し、WCAG 2 のコントラストを検証する。
// 使い方: node scripts/palette.mjs          … 表を表示し、基準を満たさない組み合わせがあれば exit 1
//         node scripts/palette.mjs --css    … tokens の CSS を出力
// 色は OKLCH で設計し、ここで sRGB の HEX に変換する。HEX を手で書き換えないこと。

const T = {
  light: {
    "surface-app": [0.972, 0.003, 255],
    "surface-log": [0.993, 0.002, 255],
    "surface-raised": [1.0, 0, 0],
    "surface-hover": [0.948, 0.004, 255],
    "border-subtle": [0.905, 0.004, 255],
    "border-control": [0.6, 0.008, 255],
    "text-1": [0.24, 0.012, 255],
    "text-2": [0.44, 0.012, 255],
    "text-3": [0.5, 0.01, 255],
    "text-disabled": [0.7, 0.006, 255],
    "text-on-accent": [1.0, 0, 0],
    "text-on-fatal": [1.0, 0, 0],
    "text-on-match": [0.24, 0.012, 255],
    accent: [0.5, 0.15, 256],
    "accent-hover": [0.44, 0.14, 256],
    "accent-fg": [0.5, 0.15, 256], // ライトでは accent と同じ値
    "accent-subtle": [0.935, 0.03, 256],
    "focus-ring": [0.55, 0.16, 256],
    "level-fatal-fill": [0.46, 0.17, 18],
    "level-error": [0.52, 0.19, 27],
    "level-warn": [0.52, 0.11, 62],
    "level-warn-mark": [0.64, 0.13, 70],
    "match-bg": [0.92, 0.14, 102],
    "match-current-bg": [0.82, 0.115, 62],
    "hist-low": [0.84, 0.006, 255],
    "hist-info": [0.7, 0.01, 255],
    // マージ表示のファイル記号の色（DESIGN.md「4.6 ファイル記号」）。
    // dataviz スキルの validate_palette.js --pairs all で確認済み（2型・1型色覚 ΔE ≥ 15.5、通常の色覚 ≥ 26.3）
    "source-1": [0.45, 0.12, 130],
    "source-2": [0.6, 0.15, 245],
    "source-3": [0.45, 0.17, 330],
  },
  dark: {
    "surface-app": [0.215, 0.006, 255],
    "surface-log": [0.185, 0.005, 255],
    "surface-raised": [0.255, 0.007, 255],
    "surface-hover": [0.275, 0.008, 255],
    "border-subtle": [0.31, 0.008, 255],
    "border-control": [0.52, 0.01, 255],
    "text-1": [0.93, 0.006, 255],
    "text-2": [0.79, 0.008, 255],
    "text-3": [0.7, 0.008, 255],
    "text-disabled": [0.5, 0.006, 255],
    "text-on-accent": [1.0, 0, 0],
    "text-on-fatal": [0.2, 0.01, 255],
    "text-on-match": [0.2, 0.01, 255],
    accent: [0.53, 0.15, 256],
    "accent-hover": [0.48, 0.15, 256],
    "accent-fg": [0.76, 0.11, 256],
    "accent-subtle": [0.31, 0.055, 256],
    "focus-ring": [0.72, 0.13, 256],
    "level-fatal-fill": [0.68, 0.17, 20],
    "level-error": [0.72, 0.16, 25],
    "level-warn": [0.82, 0.13, 80],
    "level-warn-mark": [0.76, 0.14, 75],
    "match-bg": [0.86, 0.14, 100],
    "match-current-bg": [0.77, 0.13, 62],
    "hist-low": [0.36, 0.008, 255],
    "hist-info": [0.5, 0.01, 255],
    // 同上（2型・1型色覚 ΔE ≥ 11.8、通常の色覚 ≥ 24.5）
    "source-1": [0.55, 0.145, 130],
    "source-2": [0.65, 0.16, 245],
    "source-3": [0.55, 0.17, 330],
  },
};

// [前景, 背景, 最低比, 種別]  text=4.5（文字）, ui=3（非テキストの UI・グラフの塗り）
const CHECKS = {
  common: [
    ["text-1", "surface-log", 4.5, "text"],
    ["text-1", "surface-app", 4.5, "text"],
    ["text-1", "surface-hover", 4.5, "text"],
    ["text-1", "surface-raised", 4.5, "text"],
    ["text-1", "accent-subtle", 4.5, "text"],
    ["text-2", "surface-log", 4.5, "text"],
    ["text-2", "surface-app", 4.5, "text"],
    ["text-2", "surface-hover", 4.5, "text"],
    ["text-2", "accent-subtle", 4.5, "text"],
    ["text-3", "surface-log", 4.5, "text"],
    ["text-3", "surface-app", 4.5, "text"],
    ["text-3", "surface-hover", 4.5, "text"],
    ["text-3", "accent-subtle", 4.5, "text"],
    ["text-on-accent", "accent", 4.5, "text"],
    ["text-on-accent", "accent-hover", 4.5, "text"],
    ["text-on-fatal", "level-fatal-fill", 4.5, "text"],
    ["level-error", "surface-log", 4.5, "text"],
    ["level-error", "accent-subtle", 4.5, "text"],
    ["level-warn", "surface-log", 4.5, "text"],
    ["level-warn", "accent-subtle", 4.5, "text"],
    ["text-on-match", "match-bg", 4.5, "text"],
    ["text-on-match", "match-current-bg", 4.5, "text"],
    ["match-current-bg", "match-bg", 1.0, "info"],
    ["border-control", "surface-log", 3, "ui"],
    ["border-control", "surface-app", 3, "ui"],
    ["focus-ring", "surface-log", 3, "ui"],
    ["focus-ring", "surface-app", 3, "ui"],
    ["focus-ring", "accent-subtle", 3, "ui"],
    ["level-warn-mark", "surface-log", 3, "ui"],
    ["level-error", "surface-app", 3, "ui"],
    ["level-fatal-fill", "surface-app", 3, "ui"],
    // ファイル記号の色の四角は、常に surface-log 色の 1px のリングで囲む（DESIGN.md「4.6 ファイル記号」）。
    // そのため選択行（accent-subtle）の上でも、比べる相手は surface-log になる。
    ["source-1", "surface-log", 3, "ui"],
    ["source-2", "surface-log", 3, "ui"],
    ["source-3", "surface-log", 3, "ui"],
    // アクセント色の文字・アイコン・線は accent-fg を使う（塗りは accent）
    ["accent-fg", "surface-log", 4.5, "text"],
    ["accent-fg", "surface-app", 4.5, "text"],
    ["accent-fg", "surface-raised", 4.5, "text"],
    ["accent-fg", "accent-subtle", 4.5, "text"],
  ],
  light: [],
  dark: [],
};

// ライトとダークで同じトークンが定義されていること（片方だけだと var() が空になる）
function checkKeyParity() {
  const l = Object.keys(T.light), d = Object.keys(T.dark);
  const onlyL = l.filter((k) => !d.includes(k)), onlyD = d.filter((k) => !l.includes(k));
  if (onlyL.length || onlyD.length) {
    console.log(`ライトだけにあるトークン: ${onlyL.join(", ") || "なし"} / ダークだけにあるトークン: ${onlyD.join(", ") || "なし"}`);
    return 1;
  }
  return 0;
}

function oklchToRgb([L, C, h]) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const outOfGamut = lin.some((v) => v < -0.001 || v > 1.001);
  const enc = lin.map((v) => {
    const c = Math.min(1, Math.max(0, v));
    const g = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
    return Math.round(g * 255);
  });
  return { rgb: enc, outOfGamut };
}
const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
function lum(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export function resolve(mode) {
  return Object.fromEntries(Object.entries(T[mode]).map(([k, v]) => [k, { ...oklchToRgb(v), oklch: v }]));
}

if (process.argv[1]?.endsWith("palette.mjs")) {
  if (process.argv.includes("--css")) {
    for (const mode of ["light", "dark"]) {
      const r = resolve(mode);
      console.log(`/* ${mode} */`);
      for (const [k, v] of Object.entries(r)) console.log(`  --ll-${k}: ${hex(v.rgb)}; /* oklch(${v.oklch.join(" ")}) */`);
    }
  } else {
    let fails = checkKeyParity();
    for (const mode of ["light", "dark"]) {
      const r = resolve(mode);
      const gamut = Object.entries(r).filter(([, v]) => v.outOfGamut).map(([k]) => k);
      if (gamut.length) console.log(`[${mode}] sRGB の範囲を超えたため、値を範囲内に切り詰めたトークン: ${gamut.join(", ")}`);
      const rows = [...CHECKS.common, ...CHECKS[mode]].map(([fg, bg, min, kind]) => {
        const v = ratio(r[fg].rgb, r[bg].rgb);
        const ok = v >= min;
        if (!ok) fails++;
        return { mode, fg, bg, fgHex: hex(r[fg].rgb), bgHex: hex(r[bg].rgb), ratio: v.toFixed(2), min, kind, result: ok ? "PASS" : "FAIL" };
      });
      console.table(rows);
    }
    console.log(fails ? `基準を満たさない組み合わせ: ${fails} 件` : "すべて基準を満たしています");
    process.exitCode = fails ? 1 : 0;
  }
}
