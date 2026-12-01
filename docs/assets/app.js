(function () {
  "use strict";

  const DATA = window.SEISMIC_DATA;
  if (!DATA) return;

  const FONT_SANS = "'PingFang SC','Noto Sans SC','Hiragino Sans GB','Microsoft YaHei',sans-serif";
  const FONT_MONO = "'JetBrains Mono','Cascadia Mono',Consolas,monospace";
  const C = {
    ink: "#222938",
    body: "#445063",
    muted: "#5E6B7E",
    rule: "#E3E8F0",
    grid: "#EDF1F6",
    recessed: "#F7F9FC",
    accent: "#4C6E96",
    accentSoft: "#EEF4FA",
    accentRing: "#D6E3F0",
    clay: "#C26B5C",
    claySoft: "#FBF2F0",
    clayRing: "#EED8D3",
    sage: "#5C8A89",
    periwinkle: "#7D88A8",
    silver: "#AEB8C6",
    sand: "#A88464",
  };

  function svgWrap(w, h, body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;
  }

  function bindActivate(node, handler) {
    node.addEventListener("click", () => handler(false));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        handler(true);
      }
    });
  }

  function fmtSignedPct(v) {
    return `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}%`;
  }

  /* ========================================================================
     01 · Hero Smooth Seismogram + 3 Interactive Pillar Cards
     ======================================================================== */
  function renderHeroPipeline() {
    const el = document.getElementById("chart-hero-pipeline");
    if (!el) return;
    const W = 620, H = 272;
    const parts = [];

    parts.push(`<defs>
      <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${C.accent}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${C.accent}" stop-opacity="0.02"/>
      </linearGradient>
    </defs>`);

    // Soft rounded instrument bay
    parts.push(`<rect x="12" y="10" width="596" height="142" rx="14" fill="${C.recessed}" stroke="${C.rule}"/>`);
    for (let gx = 62; gx <= 562; gx += 62.5) {
      parts.push(`<line x1="${gx}" y1="14" x2="${gx}" y2="148" stroke="#E9EEF5" stroke-width="1"/>`);
    }
    parts.push(`<line x1="20" y1="81" x2="600" y2="81" stroke="#DCE3EC" stroke-dasharray="3 4"/>`);

    // Smooth deterministic seismic waveform + translucent envelope fill
    const pts = [];
    const envTop = [];
    const envBot = [];
    for (let i = 0; i <= 260; i++) {
      const t = i / 260;
      const x = 22 + t * 576;
      const pEnv = Math.exp(-Math.pow((t - 0.24) / 0.045, 2)) * 16;
      const sEnv = t > 0.31 ? Math.exp(-(t - 0.34) * 5.2) * (1 - Math.exp(-Math.pow((t - 0.31) / 0.04, 2))) * 54 : 0;
      const micro = (Math.sin(i * 1.7) * 0.5 + Math.cos(i * 3.1) * 0.5) * 1.6;
      const env = pEnv + sEnv + 2.4;
      const y = 81 - (pEnv * Math.sin(i * 0.85) + sEnv * Math.sin(i * 0.52 + 0.35) * Math.cos(i * 0.13) + micro);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      if (i % 3 === 0) {
        envTop.push(`${x.toFixed(1)},${(81 - env).toFixed(1)}`);
        envBot.unshift(`${x.toFixed(1)},${(81 + env).toFixed(1)}`);
      }
    }
    parts.push(`<polygon points="${envTop.concat(envBot).join(" ")}" fill="url(#waveGrad)"/>`);
    parts.push(`<polyline points="${pts.join(" ")}" fill="none" stroke="${C.accent}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`);

    // Soft-halo focal markers
    parts.push(`<line x1="158" y1="20" x2="158" y2="142" stroke="${C.accentRing}" stroke-width="1.2" stroke-dasharray="3 3"/>`);
    parts.push(`<circle cx="158" cy="67" r="7" fill="${C.accent}" opacity="0.14"/>`);
    parts.push(`<circle cx="158" cy="67" r="3.4" fill="${C.accent}" stroke="#FFFFFF" stroke-width="1.4"/>`);
    parts.push(`<rect x="86" y="21" width="64" height="20" rx="10" fill="#FFFFFF" stroke="${C.accentRing}"/>`);
    parts.push(`<text x="118" y="34.5" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.2" font-weight="600" fill="${C.accent}">时变幅值</text>`);

    parts.push(`<circle cx="235" cy="31" r="8.5" fill="${C.clay}" opacity="0.16"/>`);
    parts.push(`<circle cx="235" cy="31" r="4" fill="${C.clay}" stroke="#FFFFFF" stroke-width="1.5"/>`);
    parts.push(`<line x1="244" y1="31" x2="262" y2="31" stroke="${C.clayRing}" stroke-width="1.3"/>`);
    parts.push(`<rect x="262" y="20" width="166" height="22" rx="11" fill="${C.claySoft}" stroke="${C.clayRing}"/>`);
    parts.push(`<text x="345" y="34.5" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="620" fill="${C.clay}">保留绝对幅值 · 对数标度消融</text>`);

    parts.push(`<text x="594" y="140" text-anchor="end" font-family="${FONT_MONO}" font-size="9.8" fill="${C.muted}">50 Hz 零相滤波 + db4 小波 · 0–100 Hz</text>`);

    // 3 sleek soft-rounded pillar cards below (clickable to jump to Slides 2, 3, 4!)
    const pillars = [
      { idx: 1, tag: "主线 01", title: "按事件验证", sub: "固定 RF 差 2.58× · 内外层 LOEO", col: C.accent, soft: C.accentSoft, ring: C.accentRing },
      { idx: 2, tag: "主线 02", title: "机理与幅值", sub: "LinearSVR MSE 降 67.3%–80.7%", col: C.clay, soft: C.claySoft, ring: C.clayRing },
      { idx: 3, tag: "主线 03", title: "融合与区间", sub: "MAE 0.811 · 事件 9 = 6.2", col: C.sage, soft: "#EEF5F5", ring: "#D2E4E4" },
    ];
    const pw = 186, gap = 19, sx0 = 12;
    pillars.forEach((pl, i) => {
      const px = sx0 + i * (pw + gap);
      parts.push(`<g data-hero-jump="${pl.idx}" role="button" tabindex="0" aria-label="跳转至${pl.tag}：${pl.title}" style="cursor:pointer">`);
      parts.push(`<rect x="${px}" y="172" width="${pw}" height="86" rx="14" fill="#FFFFFF" stroke="${C.rule}"/>`);
      parts.push(`<rect x="${px + 12}" y="184" width="54" height="19" rx="9.5" fill="${pl.soft}" stroke="${pl.ring}"/>`);
      parts.push(`<text x="${px + 39}" y="197" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" fill="${pl.col}">${pl.tag}</text>`);
      parts.push(`<text x="${px + 13}" y="224" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" fill="${C.ink}">${pl.title}</text>`);
      parts.push(`<text x="${px + 13}" y="244" font-family="${FONT_SANS}" font-size="10.4" fill="${C.muted}">${pl.sub}</text>`);
      parts.push(`</g>`);
      if (i < pillars.length - 1) {
        const ax = px + pw + 4;
        parts.push(`<path d="M${ax} 215h9m-3.2-3.5 3.5 3.5-3.5 3.5" fill="none" stroke="${C.silver}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    });

    el.innerHTML = svgWrap(W, H, parts.join(""));
    el.querySelectorAll("[data-hero-jump]").forEach((node) => {
      bindActivate(node, (viaKey) => goToSlide(Number(node.getAttribute("data-hero-jump")), { moveFocus: viaKey }));
    });
  }

  /* ========================================================================
     02 · Split Matrix (Interactive) + Protocol MSE Comparison
     ======================================================================== */
  let splitMode = "random";
  let heldEventRow = 4;
  let protoScope = "rf";

  const RANDOM_MASKS = [
    new Set([2, 7, 13, 18]),
    new Set([0, 5, 11, 16]),
    new Set([3, 9, 14, 19]),
    new Set([1, 6, 12, 17]),
    new Set([4, 8, 15, 18]),
    new Set([2, 10, 13, 19]),
    new Set([0, 7, 11, 15]),
  ];

  function renderSplitMatrix() {
    const el = document.getElementById("chart-split-matrix");
    if (!el) return;
    const W = 310, H = 278;
    const parts = [];
    const isRand = splitMode === "random";

    parts.push(`<rect x="6" y="6" width="298" height="266" rx="14" fill="${C.recessed}" stroke="${C.rule}"/>`);
    parts.push(`<text x="20" y="30" font-family="${FONT_SANS}" font-size="12.5" font-weight="680" fill="${isRand ? C.clay : C.accent}">${isRand ? "随机切分示意：同事件跨两侧" : "留一事件 LOEO：整事件隔离"}</text>`);
    parts.push(`<text x="20" y="47" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">${isRand ? "示意 112 条训练 / 28 条测试" : `点选任意行切换留出事件（当前 E${heldEventRow + 1}）`}</text>`);

    for (let r = 0; r < 7; r++) {
      const y = 63 + r * 24;
      const isHold = !isRand && r === heldEventRow;
      const interactiveAttrs = isRand
        ? ""
        : ` role="button" tabindex="0" aria-pressed="${isHold}" aria-label="切换留出测试事件 E${r + 1}"`;
      parts.push(`<g data-hold-row="${r}"${interactiveAttrs} style="cursor:${isRand ? "default" : "pointer"}">`);
      if (isHold) {
        parts.push(`<rect x="14" y="${y - 4}" width="282" height="20" rx="10" fill="${C.accentSoft}" stroke="${C.accentRing}"/>`);
      }
      parts.push(`<text x="22" y="${y + 9.5}" font-family="${FONT_MONO}" font-size="10.2" font-weight="${isHold ? "700" : "500"}" fill="${isHold ? C.accent : C.muted}">E${r + 1}</text>`);
      for (let c = 0; c < 20; c++) {
        const cx = 46 + c * 12.1;
        let fill = "#DCE3EC";
        if (isRand && RANDOM_MASKS[r].has(c)) fill = C.clay;
        if (isHold) fill = C.accent;
        parts.push(`<rect x="${cx.toFixed(1)}" y="${y}" width="9.2" height="11.5" rx="3.5" fill="${fill}"/>`);
      }
      parts.push(`</g>`);
    }

    parts.push(`<rect x="20" y="242" width="10" height="10" rx="3.5" fill="#DCE3EC"/>`);
    parts.push(`<text x="35" y="250.5" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">训练台站</text>`);
    parts.push(`<rect x="102" y="242" width="10" height="10" rx="3.5" fill="${isRand ? C.clay : C.accent}"/>`);
    parts.push(`<text x="117" y="250.5" font-family="${FONT_SANS}" font-size="10.5" fill="${isRand ? C.clay : C.accent}" font-weight="600">${isRand ? "同事件随机测试台站" : "完整留出测试事件"}</text>`);

    el.innerHTML = svgWrap(W, H, parts.join(""));
    if (!isRand) {
      el.querySelectorAll("[data-hold-row]").forEach((rowNode) => {
        bindActivate(rowNode, (viaKey) => {
          heldEventRow = Number(rowNode.getAttribute("data-hold-row"));
          renderSplitMatrix();
          if (viaKey) {
            const nextNode = el.querySelector(`[data-hold-row="${heldEventRow}"]`);
            if (nextNode) nextNode.focus();
          }
        });
      });
    }
  }

  function renderProtocolMse() {
    const el = document.getElementById("chart-protocol-mse");
    if (!el) return;
    const W = 370, H = 278;
    const parts = [];
    const rows = DATA.protocol_combined_raw;

    if (protoScope === "rf") {
      const rf = rows.find((r) => r.model === "RF");
      parts.push(`<text x="16" y="26" font-family="${FONT_SANS}" font-size="13" font-weight="680" fill="${C.ink}">固定随机森林（Combined, raw）</text>`);
      parts.push(`<text x="16" y="44" font-family="${FONT_SANS}" font-size="11" fill="${C.muted}">固定特征与参数，仅改划分协议的台站级 MSE</text>`);

      const baseY = 224, maxH = 142, maxV = 1.65;
      const hRand = (rf.random_mse / maxV) * maxH;
      const hLoeo = (rf.loeo_mse / maxV) * maxH;

      [0, 0.5, 1.0, 1.5].forEach((tk) => {
        const gy = baseY - (tk / maxV) * maxH;
        parts.push(`<line x1="48" y1="${gy.toFixed(1)}" x2="348" y2="${gy.toFixed(1)}" stroke="${C.grid}"/>`);
        parts.push(`<text x="40" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${C.muted}">${tk.toFixed(1)}</text>`);
      });

      parts.push(`<rect x="82" y="${(baseY - hRand).toFixed(1)}" width="74" height="${hRand.toFixed(1)}" rx="10" fill="#CFD8E4"/>`);
      parts.push(`<text x="119" y="${(baseY - hRand - 9).toFixed(1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="14.5" font-weight="700" fill="${C.body}">${rf.random_mse.toFixed(3)}</text>`);
      parts.push(`<text x="119" y="244" text-anchor="middle" font-family="${FONT_SANS}" font-size="12" fill="${C.body}">随机 80/20</text>`);
      parts.push(`<text x="119" y="260" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${C.muted}">×300 次平均</text>`);

      parts.push(`<rect x="218" y="${(baseY - hLoeo).toFixed(1)}" width="74" height="${hLoeo.toFixed(1)}" rx="10" fill="${C.clay}" opacity="0.88"/>`);
      parts.push(`<text x="255" y="${(baseY - hLoeo - 9).toFixed(1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="14.5" font-weight="700" fill="${C.clay}">${rf.loeo_mse.toFixed(3)}</text>`);
      parts.push(`<text x="255" y="244" text-anchor="middle" font-family="${FONT_SANS}" font-size="12" font-weight="680" fill="${C.ink}">留一事件 LOEO</text>`);
      parts.push(`<text x="255" y="260" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${C.muted}">整事件隔离</text>`);

      parts.push(`<path d="M126 ${(baseY - hRand - 28).toFixed(1)} C 154 78, 186 78, 214 ${(baseY - hLoeo + 14).toFixed(1)}" fill="none" stroke="${C.clay}" stroke-width="1.4" stroke-dasharray="3 3"/>`);
      parts.push(`<rect x="148" y="63" width="64" height="24" rx="12" fill="${C.claySoft}" stroke="${C.clayRing}"/>`);
      parts.push(`<text x="180" y="79" text-anchor="middle" font-family="${FONT_MONO}" font-size="12.5" font-weight="700" fill="${C.clay}">${rf.ratio.toFixed(2)}×</text>`);
    } else {
      parts.push(`<text x="12" y="24" font-family="${FONT_SANS}" font-size="12.5" font-weight="680" fill="${C.ink}">Combined + raw 全 5 模型台站 MSE 对照</text>`);
      parts.push(`<circle cx="16" cy="43" r="4" fill="#FFFFFF" stroke="${C.silver}" stroke-width="2"/><text x="25" y="47" font-family="${FONT_SANS}" font-size="10.5" fill="${C.body}">随机 80/20</text>`);
      parts.push(`<circle cx="100" cy="43" r="4" fill="${C.clay}"/><text x="109" y="47" font-family="${FONT_SANS}" font-size="10.5" font-weight="600" fill="${C.ink}">留一事件 LOEO</text>`);

      const x0 = 84, x1 = 304, maxV = 8.4;
      const sx = (v) => x0 + (v / maxV) * (x1 - x0);
      [0, 2, 4, 6, 8].forEach((tk) => {
        const tx = sx(tk);
        parts.push(`<line x1="${tx.toFixed(1)}" y1="58" x2="${tx.toFixed(1)}" y2="244" stroke="${C.grid}"/>`);
        parts.push(`<text x="${tx.toFixed(1)}" y="261" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${C.muted}">${tk}</text>`);
      });

      const order = ["RF", "LS-SVM", "SVM", "MLP", "LinearSVR"];
      order.forEach((mod, i) => {
        const r = rows.find((d) => d.model === mod);
        if (!r) return;
        const y = 78 + i * 38;
        const hero = mod === "RF";
        const xr = sx(r.random_mse), xl = sx(r.loeo_mse);
        if (hero) {
          parts.push(`<rect x="8" y="${y - 16}" width="354" height="32" rx="10" fill="${C.claySoft}" opacity="0.65"/>`);
        }
        parts.push(`<text x="${x0 - 8}" y="${y + 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" font-weight="${hero ? "700" : "500"}" fill="${hero ? C.ink : C.body}">${mod}</text>`);
        parts.push(`<line x1="${xr.toFixed(1)}" y1="${y}" x2="${xl.toFixed(1)}" y2="${y}" stroke="${hero ? C.clay : C.accent}" stroke-width="${hero ? 2.8 : 2}" stroke-linecap="round"/>`);
        parts.push(`<circle cx="${xr.toFixed(1)}" cy="${y}" r="4.2" fill="#FFFFFF" stroke="${C.silver}" stroke-width="2"/>`);
        parts.push(`<circle cx="${xl.toFixed(1)}" cy="${y}" r="4.6" fill="${hero ? C.clay : C.accent}"/>`);
        parts.push(`<text x="336" y="${y + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${hero ? C.clay : C.accent}">${r.ratio.toFixed(2)}×</text>`);
        if (xl < 235) {
          parts.push(`<text x="${(xl + 8).toFixed(1)}" y="${y + 3.5}" font-family="${FONT_MONO}" font-size="9.5" fill="${C.muted}">${r.random_mse.toFixed(2)}→${r.loeo_mse.toFixed(2)}</text>`);
        } else {
          parts.push(`<text x="${(xl - 6).toFixed(1)}" y="${y - 8}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="${C.muted}">${r.random_mse.toFixed(2)}→${r.loeo_mse.toFixed(2)}</text>`);
        }
      });
    }
    el.innerHTML = svgWrap(W, H, parts.join(""));
  }

  /* ========================================================================
     02B · Classification Matrix (Inside Probe Drawer)
     ======================================================================== */
  let clsMetric = "accuracy";

  function renderClassificationChart() {
    const el = document.getElementById("chart-classification");
    const pills = document.getElementById("recall-pills");
    if (pills && !pills.childElementCount) {
      pills.innerHTML = DATA.natural_recall.map((ev) => `<span class="recall-pill">E${ev} · 20/20</span>`).join("");
    }
    if (!el) return;

    const W = 600, H = 264;
    const isAcc = clsMetric === "accuracy";
    const x0 = 142, x1 = 526;
    const minV = isAcc ? 65 : 0.40;
    const maxV = isAcc ? 102 : 1.03;
    const sx = (v) => x0 + ((v - minV) / (maxV - minV)) * (x1 - x0);

    const parts = [];
    const modColors = { BP: C.clay, "PSO-GRNN": C.accent, GRNN: C.sage, MLP: C.silver };
    let lx = 142;
    Object.entries(modColors).forEach(([m, col]) => {
      parts.push(`<circle cx="${lx}" cy="18" r="4.5" fill="${col}"/>`);
      parts.push(`<text x="${lx + 8}" y="22" font-family="${FONT_MONO}" font-size="10.8" font-weight="${m === "BP" ? "700" : "500"}" fill="${m === "BP" ? C.ink : C.body}">${m}</text>`);
      lx += m === "PSO-GRNN" ? 96 : 70;
    });
    parts.push(`<text x="562" y="22" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.2" fill="${C.muted}">BP 得分</text>`);

    const ticks = isAcc ? [70, 80, 90, 100] : [0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
    ticks.forEach((t) => {
      const tx = sx(t);
      parts.push(`<line x1="${tx.toFixed(1)}" y1="34" x2="${tx.toFixed(1)}" y2="232" stroke="${C.grid}"/>`);
      parts.push(`<text x="${tx.toFixed(1)}" y="248" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${C.muted}">${isAcc ? t + "%" : t.toFixed(1)}</text>`);
    });

    const groups = [
      { key: "Combined", label: "联合特征 (25维)", hero: true },
      { key: "General", label: "一般统计量 (6维)", hero: false },
      { key: "HHT_AE", label: "HHT 能量熵 (3维)", hero: false },
      { key: "HHT_IF", label: "HHT 频率熵 (3维)", hero: false },
      { key: "Spectrum", label: "纯物理频谱 (10维)", hero: false },
      { key: "MFCC", label: "MFCC 样本熵 (3维)", hero: false },
    ];

    groups.forEach((g, i) => {
      const y = 52 + i * 33;
      const items = DATA.classification.filter((r) => r.features === g.key);
      const vals = items.map((r) => r[clsMetric]);
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const bp = items.find((r) => r.model === "BP");

      if (g.hero) {
        parts.push(`<rect x="8" y="${y - 14}" width="584" height="28" rx="10" fill="${C.claySoft}" opacity="0.55"/>`);
      }
      parts.push(`<text x="${x0 - 12}" y="${y + 4}" text-anchor="end" font-family="${FONT_SANS}" font-size="11.5" font-weight="${g.hero ? "700" : "500"}" fill="${g.hero ? C.ink : C.body}">${g.label}</text>`);
      parts.push(`<line x1="${sx(lo).toFixed(1)}" y1="${y}" x2="${sx(hi).toFixed(1)}" y2="${y}" stroke="#D8E0EB" stroke-width="2.6" stroke-linecap="round"/>`);

      ["MLP", "GRNN", "PSO-GRNN", "BP"].forEach((mod) => {
        const it = items.find((r) => r.model === mod);
        if (!it) return;
        const cx = sx(it[clsMetric]);
        parts.push(`<circle cx="${cx.toFixed(1)}" cy="${y}" r="${mod === "BP" ? 5.2 : 4}" fill="${modColors[mod]}" stroke="#FFFFFF" stroke-width="1.3"/>`);
      });

      const bpVal = bp ? (isAcc ? `${bp.accuracy.toFixed(bp.accuracy === 100 ? 0 : 1)}%` : bp.macro_f1.toFixed(3)) : "";
      parts.push(`<text x="562" y="${y + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${g.hero ? C.clay : C.accent}">${bpVal}</text>`);
    });

    el.innerHTML = svgWrap(W, H, parts.join(""));
  }

  /* ========================================================================
     03 · Raw vs Log Amplitude Ablation (Soft Morandi Dumbbell / Bar)
     ======================================================================== */
  let ampMode = "svr";

  function renderAmplitudeChart() {
    const el = document.getElementById("chart-amplitude");
    if (!el) return;
    const W = 660, H = 342;
    const parts = [];

    if (ampMode === "all") {
      const rows = [
        { lbl: "LinearSVR · 联合 25维", f: "Combined", m: "LinearSVR", hero: true },
        { lbl: "LinearSVR · 一般 6维", f: "General", m: "LinearSVR", hero: true },
        { lbl: "MLP · 联合 25维", f: "Combined", m: "MLP", hero: false },
        { lbl: "SVM · 联合 25维", f: "Combined", m: "SVM", hero: false },
        { lbl: "RF · 联合 25维", f: "Combined", m: "RF", hero: false },
        { lbl: "LS-SVM · 联合 25维", f: "Combined", m: "LS-SVM", hero: false },
        { lbl: "SVM · 一般 6维", f: "General", m: "SVM", hero: false },
      ];
      const x0 = 178, x1 = 544, maxV = 6.2;
      const sx = (v) => x0 + (v / maxV) * (x1 - x0);

      [0, 1, 2, 3, 4, 5, 6].forEach((t) => {
        const tx = sx(t);
        parts.push(`<line x1="${tx.toFixed(1)}" y1="18" x2="${tx.toFixed(1)}" y2="306" stroke="${C.grid}"/>`);
        parts.push(`<text x="${tx.toFixed(1)}" y="324" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" fill="${C.muted}">${t}</text>`);
      });
      parts.push(`<text x="${(x0 + x1) / 2}" y="338" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" fill="${C.muted}">外层留一事件验证 · 事件均值 MSE（越低越好）</text>`);
      parts.push(`<rect x="10" y="20" width="640" height="86" rx="14" fill="${C.recessed}" stroke="${C.rule}"/>`);
      parts.push(`<text x="18" y="128" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">同折其余模型对照（核方法尺度偏好分化，因此将 raw/log 选择置入内层）</text>`);

      const ys = [45, 85, 152, 184, 216, 248, 280];
      rows.forEach((cfg, idx) => {
        const d = DATA.amplitude.find((r) => r.features === cfg.f && r.model === cfg.m);
        if (!d) return;
        const y = ys[idx];
        const xr = sx(d.raw_event_mse), xl = sx(d.log_event_mse);
        const improved = d.log_event_mse < d.raw_event_mse;
        const col = cfg.hero ? C.clay : (improved ? C.accent : C.sand);

        parts.push(`<text x="${x0 - 12}" y="${y + 4}" text-anchor="end" font-family="${FONT_SANS}" font-size="${cfg.hero ? 12 : 11.5}" font-weight="${cfg.hero ? "680" : "500"}" fill="${cfg.hero ? C.ink : C.body}">${cfg.lbl}</text>`);
        parts.push(`<line x1="${xr.toFixed(1)}" y1="${y}" x2="${xl.toFixed(1)}" y2="${y}" stroke="${col}" stroke-width="${cfg.hero ? 3.2 : 2.2}" stroke-linecap="round" opacity="0.88"/>`);
        parts.push(`<circle cx="${xr.toFixed(1)}" cy="${y}" r="${cfg.hero ? 5.2 : 4.2}" fill="#FFFFFF" stroke="${C.silver}" stroke-width="2"/>`);
        if (cfg.hero) {
          parts.push(`<circle cx="${xl.toFixed(1)}" cy="${y}" r="9.5" fill="${col}" opacity="0.14"/>`);
        }
        parts.push(`<circle cx="${xl.toFixed(1)}" cy="${y}" r="${cfg.hero ? 5.4 : 4.3}" fill="${col}" stroke="#FFFFFF" stroke-width="1.3"/>`);

        if (Math.abs(xr - xl) > 54) {
          if (xr > xl) {
            parts.push(`<text x="${(xr + 8).toFixed(1)}" y="${y + 3.5}" font-family="${FONT_MONO}" font-size="10.5" fill="${C.muted}">${d.raw_event_mse.toFixed(3)}</text>`);
            parts.push(`<text x="${(xl - 10).toFixed(1)}" y="${y + 3.5}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${col}">${d.log_event_mse.toFixed(3)}</text>`);
          } else {
            parts.push(`<text x="${(xr - 8).toFixed(1)}" y="${y + 3.5}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${C.muted}">${d.raw_event_mse.toFixed(3)}</text>`);
            parts.push(`<text x="${(xl + 10).toFixed(1)}" y="${y + 3.5}" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${col}">${d.log_event_mse.toFixed(3)}</text>`);
          }
        } else {
          parts.push(`<text x="${(Math.max(xr, xl) + 8).toFixed(1)}" y="${y + 3.5}" font-family="${FONT_MONO}" font-size="10" fill="${C.muted}">${d.raw_event_mse.toFixed(2)}→${d.log_event_mse.toFixed(2)}</text>`);
        }

        const pctTxt = fmtSignedPct(d.pct_change);
        if (cfg.hero) {
          parts.push(`<rect x="576" y="${y - 11.5}" width="68" height="23" rx="11.5" fill="${C.claySoft}" stroke="${C.clayRing}"/>`);
          parts.push(`<text x="610" y="${y + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${C.clay}">${pctTxt}</text>`);
        } else {
          parts.push(`<text x="610" y="${y + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="600" fill="${d.pct_change < -3 ? C.accent : (d.pct_change > 3 ? C.sand : C.muted)}">${pctTxt}</text>`);
        }
      });
    } else {
      const g = DATA.amplitude.find((r) => r.features === "General" && r.model === "LinearSVR");
      const cb = DATA.amplitude.find((r) => r.features === "Combined" && r.model === "LinearSVR");
      const baseY = 258, maxH = 186, maxV = 6.2;
      [0, 2, 4, 6].forEach((t) => {
        const gy = baseY - (t / maxV) * maxH;
        parts.push(`<line x1="62" y1="${gy.toFixed(1)}" x2="626" y2="${gy.toFixed(1)}" stroke="${C.grid}"/>`);
        parts.push(`<text x="52" y="${(gy + 4).toFixed(1)}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${C.muted}">${t}</text>`);
      });
      parts.push(`<text x="20" y="164" transform="rotate(-90 20 164)" text-anchor="middle" font-family="${FONT_SANS}" font-size="11.5" fill="${C.muted}">事件级 MSE</text>`);

      const groups = [
        { x: 146, title: "一般特征 · 6 维", d: g },
        { x: 422, title: "联合特征 · 25 维", d: cb },
      ];
      groups.forEach((gr) => {
        if (!gr.d) return;
        const hR = (gr.d.raw_event_mse / maxV) * maxH;
        const hL = (gr.d.log_event_mse / maxV) * maxH;
        parts.push(`<rect x="${gr.x}" y="${(baseY - hR).toFixed(1)}" width="66" height="${hR.toFixed(1)}" rx="10" fill="#CFD8E4"/>`);
        parts.push(`<text x="${gr.x + 33}" y="${(baseY - hR - 8).toFixed(1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" fill="${C.body}">${gr.d.raw_event_mse.toFixed(3)}</text>`);

        parts.push(`<rect x="${gr.x + 80}" y="${(baseY - hL).toFixed(1)}" width="66" height="${hL.toFixed(1)}" rx="10" fill="${C.clay}" opacity="0.88"/>`);
        parts.push(`<text x="${gr.x + 113}" y="${(baseY - hL - 8).toFixed(1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" fill="${C.clay}">${gr.d.log_event_mse.toFixed(3)}</text>`);

        parts.push(`<text x="${gr.x + 73}" y="284" text-anchor="middle" font-family="${FONT_SANS}" font-size="13" font-weight="680" fill="${C.ink}">${gr.title}</text>`);
        parts.push(`<rect x="${gr.x + 23}" y="294" width="100" height="24" rx="12" fill="${C.claySoft}" stroke="${C.clayRing}"/>`);
        parts.push(`<text x="${gr.x + 73}" y="310" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${C.clay}">MSE ${fmtSignedPct(gr.d.pct_change)}</text>`);
        parts.push(`<text x="${gr.x + 73}" y="333" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" fill="${C.muted}">事件 MAE：${gr.d.raw_event_mae.toFixed(3)} → ${gr.d.log_event_mae.toFixed(3)}</text>`);
      });

      parts.push(`<rect x="442" y="18" width="12" height="12" rx="4" fill="#CFD8E4"/><text x="460" y="28" font-family="${FONT_SANS}" font-size="11.5" fill="${C.body}">原值 raw</text>`);
      parts.push(`<rect x="536" y="18" width="12" height="12" rx="4" fill="${C.clay}" opacity="0.88"/><text x="554" y="28" font-family="${FONT_SANS}" font-size="11.5" font-weight="600" fill="${C.ink}">对数 log</text>`);
    }
    el.innerHTML = svgWrap(W, H, parts.join(""));
  }

  /* ========================================================================
     03B · 25-Dim Features & EMD/CEEMDAN (Inside Probe Drawer)
     ======================================================================== */
  const FEATURE_GROUPS = [
    {
      key: "General",
      name: "一般时域统计量",
      dim: 6,
      color: C.accent,
      short: "均值、标准差、正负峰值、峰度、偏度",
      detail: "直接承载绝对幅值与冲击尖锐度；对 std / max / min 比较 raw 与 log10(|x|) 表征；置换重要性中 std (+0.508)、min_value (+0.264) 与 kurt (+0.210) 居前三。",
    },
    {
      key: "HHT",
      name: "HHT 样本熵",
      dim: 6,
      color: C.sage,
      short: "前 3 阶 IMF 瞬时频率熵 (3) + 瞬时能量熵 (3)",
      detail: "镜像端点 EMD + Hilbert 频率质量筛选，模板不跨缺口拼接；在震源分类中单独达 95.3%–97.3%。",
    },
    {
      key: "MFCC",
      name: "MFCC 样本熵",
      dim: 3,
      color: C.clay,
      short: "倒谱系数 c1、c9 与二阶差分 ΔΔc1 样本熵",
      detail: "声学倒谱复杂度对照；生产未正则样本熵无定义率 13/570 = 2.28%，经有限匹配率正则化后清零。",
    },
    {
      key: "Spectrum",
      name: "纯物理频谱特征",
      dim: 10,
      color: C.periwinkle,
      short: "7 频带能量占比、谱质心、主频、过零率",
      detail: "覆盖 0–100 Hz 奈奎斯特区间；分类中纯频谱 + BP 达 95.88%（F1 0.930），回归中 0–0.5 Hz 低频占比重要性居第 4（+0.165）。",
    },
  ];
  let activeFeatIdx = 0;

  function renderFeaturesChart() {
    const el = document.getElementById("chart-features");
    const strip = document.getElementById("feature-detail-strip");
    if (!el || !strip) return;

    const W = 760, H = 248;
    const parts = [];
    const barX = 14, barW = 732, barY = 14, barH = 26;

    let curX = barX;
    FEATURE_GROUPS.forEach((g, idx) => {
      const segW = (g.dim / 25) * barW;
      const isAct = idx === activeFeatIdx;
      parts.push(`<g data-feat-kind="bar" data-feat-idx="${idx}" role="button" tabindex="0" aria-pressed="${isAct}" aria-label="查看${g.name}（${g.dim}维）" style="cursor:pointer">`);
      parts.push(`<rect x="${curX.toFixed(1)}" y="${barY}" width="${(segW - 4).toFixed(1)}" height="${barH}" rx="8" fill="${g.color}" opacity="${isAct ? 0.95 : 0.65}"/>`);
      parts.push(`<text x="${(curX + segW / 2 - 2).toFixed(1)}" y="${barY + 17}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="#FFFFFF">${g.name.slice(0, 4)} · ${g.dim}维</text>`);
      parts.push(`</g>`);
      curX += segW;
    });

    FEATURE_GROUPS.forEach((g, idx) => {
      const y = 56 + idx * 45;
      const isAct = idx === activeFeatIdx;
      parts.push(`<g data-feat-kind="row" data-feat-idx="${idx}" role="button" tabindex="0" aria-pressed="${isAct}" aria-label="${g.name}，${g.dim}维：${g.short}" style="cursor:pointer">`);
      parts.push(`<rect x="14" y="${y}" width="732" height="37" rx="11" fill="${isAct ? C.accentSoft : C.recessed}" stroke="${isAct ? C.accentRing : C.rule}"/>`);
      parts.push(`<circle cx="32" cy="${y + 18.5}" r="4.5" fill="${g.color}"/>`);
      parts.push(`<text x="46" y="${y + 22.5}" font-family="${FONT_SANS}" font-size="12.5" font-weight="680" fill="${C.ink}">${g.name}</text>`);
      parts.push(`<text x="182" y="${y + 22.5}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${g.color}">${String(g.dim).padStart(2, "0")} 维</text>`);
      parts.push(`<text x="236" y="${y + 22.5}" font-family="${FONT_SANS}" font-size="12" fill="${C.body}">${g.short}</text>`);
      parts.push(`</g>`);
    });

    el.innerHTML = svgWrap(W, H, parts.join(""));
    el.querySelectorAll("[data-feat-idx]").forEach((node) => {
      bindActivate(node, (viaKey) => {
        const kind = node.getAttribute("data-feat-kind");
        activeFeatIdx = Number(node.getAttribute("data-feat-idx"));
        renderFeaturesChart();
        if (viaKey) {
          const nextNode = el.querySelector(`[data-feat-kind="${kind}"][data-feat-idx="${activeFeatIdx}"]`);
          if (nextNode) nextNode.focus();
        }
      });
    });

    const cur = FEATURE_GROUPS[activeFeatIdx];
    strip.innerHTML = `<span class="ds-badge">${cur.key} · ${cur.dim} 维</span><span><strong>${cur.name}：</strong>${cur.detail}</span>`;
  }

  function renderStabilityChart() {
    const el = document.getElementById("chart-stability");
    if (!el) return;
    const W = 760, H = 236;
    const parts = [];

    parts.push(`<text x="16" y="22" font-family="${FONT_SANS}" font-size="12.5" font-weight="680" fill="${C.ink}">30 dB 噪声下 HHT 熵漂移（EMD vs CEEMDAN）</text>`);
    parts.push(`<circle cx="20" cy="40" r="4.2" fill="${C.accent}"/><text x="30" y="44" font-family="${FONT_SANS}" font-size="11" fill="${C.body}">EMD（主流程）</text>`);
    parts.push(`<circle cx="132" cy="40" r="4.2" fill="${C.clay}"/><text x="142" y="44" font-family="${FONT_SANS}" font-size="11" fill="${C.body}">CEEMDAN（仅 3/5 漂移更小）</text>`);

    const x0 = 76, x1 = 446, maxV = 0.36;
    const sx = (v) => x0 + (v / maxV) * (x1 - x0);
    [0, 0.1, 0.2, 0.3].forEach((t) => {
      const tx = sx(t);
      parts.push(`<line x1="${tx.toFixed(1)}" y1="56" x2="${tx.toFixed(1)}" y2="206" stroke="${C.grid}"/>`);
      parts.push(`<text x="${tx.toFixed(1)}" y="222" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.2" fill="${C.muted}">${t.toFixed(1)}</text>`);
    });

    DATA.decomposition.forEach((d, i) => {
      const y = 74 + i * 30;
      const xe = sx(d.emd), xc = sx(d.ceemdan);
      parts.push(`<text x="${x0 - 10}" y="${y + 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" font-weight="600" fill="${C.ink}">事件 ${d.event}</text>`);
      parts.push(`<line x1="${xe.toFixed(1)}" y1="${y}" x2="${xc.toFixed(1)}" y2="${y}" stroke="${d.ceemdan_better ? C.clay : C.accent}" stroke-width="2.2" stroke-linecap="round" opacity="0.78"/>`);
      parts.push(`<circle cx="${xe.toFixed(1)}" cy="${y}" r="4.5" fill="${C.accent}" stroke="#FFFFFF" stroke-width="1.2"/>`);
      parts.push(`<circle cx="${xc.toFixed(1)}" cy="${y}" r="4.5" fill="${C.clay}" stroke="#FFFFFF" stroke-width="1.2"/>`);
      const hi = Math.max(xe, xc);
      const tag = d.ceemdan_better ? "CEEMDAN↓" : "EMD↓";
      if (hi < 385) {
        parts.push(`<text x="${(hi + 8).toFixed(1)}" y="${y + 3.5}" font-family="${FONT_MONO}" font-size="10" fill="${d.ceemdan_better ? C.clay : C.accent}">${tag}</text>`);
      } else {
        parts.push(`<text x="${((xe + xc) / 2).toFixed(1)}" y="${y - 9}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="600" fill="${C.clay}">${tag}</text>`);
      }
    });

    // Right rounded panel: MFCC 2.28% -> 0%
    parts.push(`<rect x="504" y="14" width="242" height="208" rx="14" fill="${C.recessed}" stroke="${C.rule}"/>`);
    parts.push(`<text x="522" y="39" font-family="${FONT_SANS}" font-size="12.5" font-weight="680" fill="${C.ink}">生产 MFCC 样本熵质量</text>`);
    parts.push(`<text x="522" y="57" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">190 波形 × 3 维 = 570 项计算</text>`);

    parts.push(`<text x="522" y="88" font-family="${FONT_SANS}" font-size="11" fill="${C.body}">原始未正则无定义率</text>`);
    parts.push(`<text x="728" y="88" text-anchor="end" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="${C.clay}">2.28%</text>`);
    parts.push(`<rect x="522" y="96" width="206" height="10" rx="5" fill="#E6EBF2"/>`);
    parts.push(`<rect x="522" y="96" width="42" height="10" rx="5" fill="${C.clay}"/>`);
    parts.push(`<text x="522" y="120" font-family="${FONT_MONO}" font-size="10" fill="${C.muted}">13 / 570 项匹配归零</text>`);

    parts.push(`<text x="522" y="152" font-family="${FONT_SANS}" font-size="11" fill="${C.body}">有限匹配率正则化后</text>`);
    parts.push(`<text x="728" y="152" text-anchor="end" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="${C.accent}">0.00%</text>`);
    parts.push(`<rect x="522" y="160" width="206" height="10" rx="5" fill="${C.accentSoft}" stroke="${C.accentRing}"/>`);
    parts.push(`<text x="522" y="184" font-family="${FONT_MONO}" font-size="10" fill="${C.accent}">−ln((A + 0.5) / (B + 1))</text>`);
    parts.push(`<text x="522" y="203" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">570 / 570 有效 · 模板不跨缺口</text>`);

    el.innerHTML = svgWrap(W, H, parts.join(""));
  }

  /* ========================================================================
     04 · Event Predictions, 20-Station Scatter & 90% Prediction Intervals
     ======================================================================== */
  function renderPredictionsChart() {
    const el = document.getElementById("chart-predictions");
    const readout = document.getElementById("ev-hover-readout");
    if (!el) return;

    const W = 660, H = 374;
    const x0 = 76, x1 = 552, vmin = 2.0, vmax = 10.8;
    const sx = (v) => x0 + ((v - vmin) / (vmax - vmin)) * (x1 - x0);
    const parts = [];

    parts.push(`<circle cx="20" cy="18" r="2.6" fill="${C.accent}" opacity="0.4"/><text x="29" y="22" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">单台站 (20)</text>`);
    parts.push(`<line x1="108" y1="18" x2="132" y2="18" stroke="${C.accent}" stroke-width="5" stroke-linecap="round" opacity="0.26"/><text x="139" y="22" font-family="${FONT_SANS}" font-size="10.5" fill="${C.body}">90% 预测区间</text>`);
    parts.push(`<circle cx="228" cy="18" r="4.5" fill="${C.accent}"/><text x="237" y="22" font-family="${FONT_SANS}" font-size="10.5" fill="${C.body}">预测均值</text>`);
    parts.push(`<polygon points="304,13 309,18 304,23 299,18" fill="${C.ink}"/><text x="315" y="22" font-family="${FONT_SANS}" font-size="10.5" font-weight="600" fill="${C.ink}">真实震级</text>`);
    parts.push(`<text x="606" y="22" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" fill="${C.muted}">预测 / 真值</text>`);

    for (let tk = 2; tk <= 10; tk++) {
      const tx = sx(tk);
      parts.push(`<line x1="${tx.toFixed(1)}" y1="34" x2="${tx.toFixed(1)}" y2="338" stroke="${C.grid}"/>`);
      parts.push(`<text x="${tx.toFixed(1)}" y="355" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" fill="${C.muted}">${tk}</text>`);
    }
    parts.push(`<text x="${(x0 + x1) / 2}" y="370" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" fill="${C.muted}">震级（M）</text>`);

    DATA.events.forEach((ev, idx) => {
      const y = 56 + idx * 36;
      const xlo = sx(ev.lo), xhi = sx(ev.hi), xm = sx(ev.mean), xt = sx(ev.truth);
      const rcol = ev.covered ? C.body : C.clay;

      parts.push(`<g class="ev-row" data-ev-idx="${idx}" tabindex="0" aria-label="事件 ${ev.event}，真值 ${ev.truth.toFixed(1)}，预测 ${ev.mean.toFixed(2)}，90%区间 ${ev.lo.toFixed(2)} 至 ${ev.hi.toFixed(2)}" style="cursor:pointer">`);
      parts.push(`<rect x="10" y="${y - 16}" width="640" height="32" rx="10" fill="transparent" class="ev-bg"/>`);
      parts.push(`<text x="${x0 - 12}" y="${y + 4}" text-anchor="end" font-family="${FONT_SANS}" font-size="11.5" font-weight="620" fill="${C.ink}">事件 ${ev.event}</text>`);

      parts.push(`<line x1="${xlo.toFixed(1)}" y1="${y}" x2="${xhi.toFixed(1)}" y2="${y}" stroke="${C.accent}" stroke-width="7" stroke-linecap="round" opacity="0.18"/>`);
      parts.push(`<line x1="${xlo.toFixed(1)}" y1="${y - 5.5}" x2="${xlo.toFixed(1)}" y2="${y + 5.5}" stroke="${C.accent}" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>`);
      parts.push(`<line x1="${xhi.toFixed(1)}" y1="${y - 5.5}" x2="${xhi.toFixed(1)}" y2="${y + 5.5}" stroke="${C.accent}" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>`);

      ev.stations.forEach((sv, j) => {
        const jy = y + ((j % 5) - 2) * 2.1;
        parts.push(`<circle cx="${sx(sv).toFixed(1)}" cy="${jy.toFixed(1)}" r="2" fill="${C.accent}" opacity="0.34"/>`);
      });

      parts.push(`<line x1="${xm.toFixed(1)}" y1="${y}" x2="${xt.toFixed(1)}" y2="${y}" stroke="${rcol}" stroke-width="1.3" stroke-dasharray="2 2"/>`);
      parts.push(`<circle cx="${xm.toFixed(1)}" cy="${y}" r="4.8" fill="${C.accent}" stroke="#FFFFFF" stroke-width="1.5"/>`);
      parts.push(`<polygon points="${xt.toFixed(1)},${y - 5.6} ${(xt + 5.6).toFixed(1)},${y} ${xt.toFixed(1)},${y + 5.6} ${(xt - 5.6).toFixed(1)},${y}" fill="${ev.covered ? C.ink : C.clay}" stroke="#FFFFFF" stroke-width="1.2"/>`);

      if (!ev.covered) {
        parts.push(`<text x="${(xt - 2).toFixed(1)}" y="${y - 9.5}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9.5" font-weight="650" fill="${C.clay}">端点收缩</text>`);
      }
      parts.push(`<text x="606" y="${y + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" fill="${rcol}">${ev.mean.toFixed(2)} / ${ev.truth.toFixed(1)}</text>`);
      parts.push(`</g>`);
    });

    const e9 = DATA.event9;
    const y9 = 316;
    const x9lo = sx(e9.lo), x9hi = sx(e9.hi), x9m = sx(e9.prediction);
    parts.push(`<line x1="16" y1="292" x2="644" y2="292" stroke="${C.rule}" stroke-dasharray="4 4"/>`);
    parts.push(`<g class="ev-row" data-ev-idx="9" tabindex="0" aria-label="事件 9，估计 ${e9.rounded.toFixed(1)}，精确 ${e9.prediction.toFixed(3)}，90%区间 ${e9.lo.toFixed(2)} 至 ${e9.hi.toFixed(2)}" style="cursor:pointer">`);
    parts.push(`<rect x="10" y="${y9 - 17}" width="640" height="34" rx="12" fill="${C.claySoft}" stroke="${C.clayRing}"/>`);
    parts.push(`<text x="${x0 - 12}" y="${y9 + 4}" text-anchor="end" font-family="${FONT_SANS}" font-size="12" font-weight="700" fill="${C.clay}">事件 9</text>`);
    parts.push(`<line x1="${x9lo.toFixed(1)}" y1="${y9}" x2="${x9hi.toFixed(1)}" y2="${y9}" stroke="${C.clay}" stroke-width="7.5" stroke-linecap="round" opacity="0.22"/>`);
    parts.push(`<line x1="${x9lo.toFixed(1)}" y1="${y9 - 6}" x2="${x9lo.toFixed(1)}" y2="${y9 + 6}" stroke="${C.clay}" stroke-width="1.5" stroke-linecap="round"/>`);
    parts.push(`<line x1="${x9hi.toFixed(1)}" y1="${y9 - 6}" x2="${x9hi.toFixed(1)}" y2="${y9 + 6}" stroke="${C.clay}" stroke-width="1.5" stroke-linecap="round"/>`);
    e9.stations.forEach((sv, j) => {
      const jy = y9 + ((j % 5) - 2) * 2.1;
      parts.push(`<circle cx="${sx(sv).toFixed(1)}" cy="${jy.toFixed(1)}" r="2.1" fill="${C.clay}" opacity="0.44"/>`);
    });
    parts.push(`<circle cx="${x9m.toFixed(1)}" cy="${y9}" r="9.5" fill="${C.clay}" opacity="0.16"/>`);
    parts.push(`<circle cx="${x9m.toFixed(1)}" cy="${y9}" r="5.5" fill="${C.clay}" stroke="#FFFFFF" stroke-width="1.6"/>`);
    parts.push(`<text x="606" y="${y9 + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${C.clay}">${e9.rounded.toFixed(1)} [${e9.lo.toFixed(2)},${e9.hi.toFixed(2)}]</text>`);
    parts.push(`</g>`);

    el.innerHTML = svgWrap(W, H, parts.join(""));

    if (readout) {
      const updateReadout = (rowNode) => {
        const idx = Number(rowNode.getAttribute("data-ev-idx"));
        if (idx === 9) {
          readout.textContent = `事件 9：预测 ${e9.prediction.toFixed(3)} · 20 台站 std ${e9.std.toFixed(3)} · 区间 [${e9.lo.toFixed(2)}, ${e9.hi.toFixed(2)}]`;
        } else {
          const ev = DATA.events[idx];
          readout.textContent = `事件 ${ev.event}：真值 ${ev.truth.toFixed(1)} · 预测 ${ev.mean.toFixed(3)} · 区间 [${ev.lo.toFixed(2)}, ${ev.hi.toFixed(2)}] · ${ev.covered ? "覆盖 ✓" : "未覆盖"}`;
        }
      };
      el.querySelectorAll(".ev-row").forEach((rowNode) => {
        rowNode.addEventListener("mouseenter", () => updateReadout(rowNode));
        rowNode.addEventListener("focus", () => updateReadout(rowNode));
      });
    }
  }

  /* ========================================================================
     04B · Mechanism & Reservoir Audit (Inside Probe Drawer)
     ======================================================================== */
  function renderMechanismChart() {
    const el = document.getElementById("chart-mechanism");
    if (!el) return;
    const W = 540, H = 250;
    const parts = [];

    parts.push(`<text x="10" y="18" font-family="${FONT_SANS}" font-size="11.5" font-weight="680" fill="${C.ink}">事件块置换重要性（Δ 事件 MAE）</text>`);
    const impLabels = {
      std: "std 标准差",
      min_value: "min_value 负峰值",
      kurt: "kurt 峰度",
      "power_0_0.5Hz": "0–0.5 Hz 占比",
      max_value: "max_value 正峰值",
      "power_2_5Hz": "2–5 Hz 占比",
    };
    const lx0 = 114, lx1 = 254, maxImp = 0.56;
    parts.push(`<line x1="${lx0}" y1="32" x2="${lx0}" y2="232" stroke="${C.rule}"/>`);
    DATA.importance.slice(0, 6).forEach((d, i) => {
      const y = 48 + i * 33;
      const vx = lx0 + (d.delta_event_mae / maxImp) * (lx1 - lx0);
      const col = i < 4 ? C.accent : C.silver;
      parts.push(`<text x="${lx0 - 8}" y="${y + 4}" text-anchor="end" font-family="${FONT_SANS}" font-size="10.5" fill="${i < 4 ? C.ink : C.body}">${impLabels[d.feature] || d.feature}</text>`);
      parts.push(`<line x1="${lx0}" y1="${y}" x2="${vx.toFixed(1)}" y2="${y}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`);
      parts.push(`<circle cx="${vx.toFixed(1)}" cy="${y}" r="4.2" fill="${col}"/>`);
      parts.push(`<text x="${(vx + 7).toFixed(1)}" y="${y + 3.5}" font-family="${FONT_MONO}" font-size="9.8" font-weight="600" fill="${col}">+${d.delta_event_mae.toFixed(3)}</text>`);
    });

    parts.push(`<line x1="298" y1="12" x2="298" y2="238" stroke="${C.grid}"/>`);
    parts.push(`<text x="310" y="18" font-family="${FONT_SANS}" font-size="11.5" font-weight="680" fill="${C.ink}">5 项先验 Spearman ρ (N=7)</text>`);
    const mechNames = {
      processed_power_integral: "滤波后平方积分",
      raw_power_integral: "原始平方积分",
      raw_peak: "原始绝对峰值",
      centroid_hz: "频谱质心 (负向)",
      low_frequency_share: "低频能量占比",
    };
    const mx0 = 466, mHalf = 36;
    const msx = (r) => mx0 + r * mHalf;
    parts.push(`<line x1="${mx0}" y1="32" x2="${mx0}" y2="224" stroke="${C.silver}" stroke-dasharray="2 2"/>`);
    parts.push(`<text x="${mx0 - mHalf}" y="239" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.2" fill="${C.muted}">−1</text>`);
    parts.push(`<text x="${mx0}" y="239" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.2" fill="${C.muted}">0</text>`);
    parts.push(`<text x="${mx0 + mHalf}" y="239" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.2" fill="${C.muted}">+1</text>`);

    ["processed_power_integral", "raw_power_integral", "raw_peak", "centroid_hz", "low_frequency_share"].forEach((k, i) => {
      const m = DATA.mechanisms.find((d) => d.feature === k);
      if (!m) return;
      const y = 52 + i * 37;
      const vx = msx(m.rho);
      const col = m.rho >= 0 ? C.accent : C.clay;
      parts.push(`<text x="310" y="${y - 4}" font-family="${FONT_SANS}" font-size="10.2" font-weight="600" fill="${C.ink}">${mechNames[k]}</text>`);
      parts.push(`<text x="310" y="${y + 10}" font-family="${FONT_MONO}" font-size="9" fill="${C.muted}">ρ=${m.rho > 0 ? "+" : ""}${m.rho.toFixed(3)} · p=${m.p.toFixed(3)}</text>`);
      parts.push(`<line x1="${mx0}" y1="${y + 2}" x2="${vx.toFixed(1)}" y2="${y + 2}" stroke="${col}" stroke-width="5.5" stroke-linecap="round" opacity="0.85"/>`);
      parts.push(`<text x="530" y="${y + 5}" text-anchor="end" font-family="${FONT_SANS}" font-size="10" font-weight="700" fill="${C.sage}">✓</text>`);
    });

    el.innerHTML = svgWrap(W, H, parts.join(""));
  }

  function renderReservoirChart() {
    const el = document.getElementById("chart-reservoir");
    if (!el) return;
    const W = 540, H = 250;
    const parts = [];
    const x0 = 142, x1 = 448;
    const minV = -0.08, maxV = 1.05;
    const sx = (v) => x0 + ((v - minV) / (maxV - minV)) * (x1 - x0);
    const zx = sx(0);

    parts.push(`<text x="10" y="18" font-family="${FONT_SANS}" font-size="11.5" font-weight="680" fill="${C.ink}">属性消融折外 R²：拆解 0.9966 信息来源</text>`);
    parts.push(`<text x="496" y="18" text-anchor="middle" font-family="${FONT_SANS}" font-size="10" fill="${C.muted}">R² / MAE</text>`);

    [0, 0.25, 0.5, 0.75, 1.0].forEach((t) => {
      const tx = sx(t);
      parts.push(`<line x1="${tx.toFixed(1)}" y1="30" x2="${tx.toFixed(1)}" y2="230" stroke="${t === 0 ? C.silver : C.grid}" stroke-dasharray="${t === 0 ? "2 2" : "none"}"/>`);
      parts.push(`<text x="${tx.toFixed(1)}" y="244" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" fill="${C.muted}">${t.toFixed(2)}</text>`);
    });

    const rowYs = [44, 72, 100, 154, 184, 214];
    DATA.reservoir.forEach((d, i) => {
      const y = rowYs[i];
      const isJump = d.key === "Intensity" || d.key === "FullPiecewise" || d.key === "Full";
      const col = isJump ? C.clay : (d.r2 > 0.2 ? C.accent : C.silver);
      const vx = sx(d.r2);
      const bx = Math.min(zx, vx);
      const bw = Math.max(3, Math.abs(vx - zx));

      if (d.key === "Intensity") {
        parts.push(`<line x1="10" y1="127" x2="530" y2="127" stroke="${C.clayRing}" stroke-dasharray="3 3"/>`);
        parts.push(`<rect x="180" y="116.5" width="232" height="21" rx="10.5" fill="${C.claySoft}" stroke="${C.clayRing}"/>`);
        parts.push(`<text x="296" y="130" text-anchor="middle" font-family="${FONT_SANS}" font-size="9.5" font-weight="680" fill="${C.clay}">加入与目标公式同源的“基本烈度” ↓</text>`);
      }

      parts.push(`<text x="${x0 - 10}" y="${y + 4}" text-anchor="end" font-family="${FONT_SANS}" font-size="10.8" font-weight="${d.key === "FullPiecewise" || d.key === "Intensity" ? "680" : "500"}" fill="${isJump ? C.ink : C.body}">${d.label}</text>`);
      parts.push(`<rect x="${bx.toFixed(1)}" y="${y - 6.5}" width="${bw.toFixed(1)}" height="13" rx="6.5" fill="${col}" opacity="${d.key === "FullPiecewise" ? 0.92 : 0.78}"/>`);
      const r2Str = d.r2.toFixed(d.key === "FullPiecewise" ? 4 : 3);
      parts.push(`<text x="496" y="${y + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.2" font-weight="${isJump ? "700" : "500"}" fill="${isJump ? C.clay : C.body}">${r2Str} / ${d.mae.toFixed(2)}</text>`);
    });

    el.innerHTML = svgWrap(W, H, parts.join(""));
  }

  /* ========================================================================
     Navigation & Dual-Mode Deck Controller
     ======================================================================== */
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const navPills = Array.from(document.querySelectorAll(".nav-pill"));
  const deckToggle = document.getElementById("deckToggle");
  const heroStartDeck = document.getElementById("heroStartDeck");
  const deckDock = document.getElementById("deckDock");
  const deckPrev = document.getElementById("deckPrev");
  const deckNext = document.getElementById("deckNext");
  const deckExit = document.getElementById("deckExit");
  const deckCounter = document.getElementById("deckCounter");
  const deckDots = document.getElementById("deckDots");
  const deckSlideTitle = document.getElementById("deckSlideTitle");

  let isDeckMode = false;
  let currentSlide = 0;
  let deckReturnFocusEl = null;

  if (deckDots) {
    deckDots.innerHTML = chapters
      .map((ch, idx) => `<button type="button" class="dock-dot${idx === 0 ? " is-active" : ""}" data-dot="${idx}" aria-label="跳到第 ${idx + 1} 页：${ch.dataset.label}"></button>`)
      .join("");
    deckDots.querySelectorAll(".dock-dot").forEach((dot) => {
      dot.addEventListener("click", () => goToSlide(Number(dot.dataset.dot)));
    });
  }

  function focusChapterHeading(idx) {
    const heading = chapters[idx] && chapters[idx].querySelector("h1, h2");
    if (heading && typeof heading.focus === "function") {
      heading.focus({ preventScroll: true });
    }
  }

  function updateNavHighlight(idx) {
    navPills.forEach((pill, i) => {
      const act = i === idx;
      pill.classList.toggle("is-active", act);
      if (act) pill.setAttribute("aria-current", "step");
      else pill.removeAttribute("aria-current");
    });
    if (deckDots) {
      deckDots.querySelectorAll(".dock-dot").forEach((dot, i) => {
        const act = i === idx;
        dot.classList.toggle("is-active", act);
        if (act) dot.setAttribute("aria-current", "step");
        else dot.removeAttribute("aria-current");
      });
    }
    if (deckCounter) deckCounter.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")}`;
    if (deckSlideTitle) deckSlideTitle.textContent = chapters[idx]?.dataset.label || "";
    if (deckPrev) deckPrev.disabled = idx === 0;
    if (deckNext) deckNext.disabled = idx === chapters.length - 1;
  }

  function goToSlide(idx, opts) {
    const clamped = Math.max(0, Math.min(chapters.length - 1, idx));
    const activeEl = document.activeElement;
    const focusInsideHiddenChapter =
      isDeckMode &&
      activeEl instanceof HTMLElement &&
      Boolean(activeEl.closest(".chapter")) &&
      !chapters[clamped].contains(activeEl);

    currentSlide = clamped;
    chapters.forEach((ch, i) => ch.classList.toggle("is-active", i === clamped));
    updateNavHighlight(clamped);
    if (!isDeckMode) {
      chapters[clamped].scrollIntoView({ behavior: "smooth", block: "start" });
      if (opts && opts.moveFocus) focusChapterHeading(clamped);
    } else {
      chapters[clamped].scrollTop = 0;
      if (focusInsideHiddenChapter || (opts && opts.moveFocus)) {
        focusChapterHeading(clamped);
      }
    }
  }

  function setDeckMode(enable, triggerEl) {
    if (enable && window.innerWidth <= 820) return;
    const nextMode = Boolean(enable);
    if (nextMode && !isDeckMode) {
      deckReturnFocusEl =
        triggerEl ||
        (document.activeElement instanceof HTMLElement && document.activeElement !== document.body
          ? document.activeElement
          : deckToggle);
    }
    const activeEl = document.activeElement;
    const focusWasInDock = activeEl instanceof HTMLElement && deckDock && deckDock.contains(activeEl);

    isDeckMode = nextMode;
    document.body.classList.toggle("deck-mode", isDeckMode);
    if (deckDock) deckDock.hidden = !isDeckMode;
    if (deckToggle) {
      deckToggle.setAttribute("aria-pressed", String(isDeckMode));
      const lbl = deckToggle.querySelector(".deck-btn-label");
      if (lbl) lbl.textContent = isDeckMode ? "退出演示" : "逐屏演示";
    }
    chapters.forEach((ch, i) => ch.classList.toggle("is-active", i === currentSlide));
    updateNavHighlight(currentSlide);

    if (isDeckMode) {
      chapters[currentSlide].scrollTop = 0;
      if (activeEl instanceof HTMLElement && activeEl.closest(".chapter") && !chapters[currentSlide].contains(activeEl)) {
        focusChapterHeading(currentSlide);
      }
    } else {
      chapters[currentSlide].scrollIntoView({ behavior: "auto", block: "start" });
      if (focusWasInDock || document.activeElement === document.body) {
        const target =
          deckReturnFocusEl && deckReturnFocusEl.isConnected && !deckReturnFocusEl.closest("[hidden]")
            ? deckReturnFocusEl
            : deckToggle;
        if (target && typeof target.focus === "function") {
          target.focus({ preventScroll: true });
        }
      }
    }
  }

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      goToSlide(Number(btn.getAttribute("data-jump")));
    });
  });

  if (deckToggle) deckToggle.addEventListener("click", () => setDeckMode(!isDeckMode, deckToggle));
  if (heroStartDeck) {
    heroStartDeck.addEventListener("click", () => {
      if (window.innerWidth <= 820) goToSlide(1);
      else setDeckMode(true, heroStartDeck);
    });
  }
  if (deckPrev) deckPrev.addEventListener("click", () => goToSlide(currentSlide - 1));
  if (deckNext) deckNext.addEventListener("click", () => goToSlide(currentSlide + 1));
  if (deckExit) deckExit.addEventListener("click", () => setDeckMode(false));

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    if (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable)) return;

    if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      setDeckMode(!isDeckMode);
      return;
    }
    if (!isDeckMode) return;

    const isInteractiveTarget =
      target instanceof Element &&
      Boolean(target.closest('button, a[href], summary, [role="button"], [role="tab"], [tabindex="0"]'));

    if (e.key === "Escape") {
      e.preventDefault();
      setDeckMode(false);
    } else if (e.key === " ") {
      if (isInteractiveTarget) return;
      e.preventDefault();
      goToSlide(currentSlide + 1, { moveFocus: true });
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      goToSlide(currentSlide + 1, { moveFocus: true });
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      goToSlide(currentSlide - 1, { moveFocus: true });
    } else if (e.key >= "1" && e.key <= String(chapters.length)) {
      e.preventDefault();
      goToSlide(Number(e.key) - 1, { moveFocus: true });
    }
  });

  if ("IntersectionObserver" in window) {
    const chapterRatios = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          const idx = Number(en.target.getAttribute("data-slide"));
          if (!Number.isNaN(idx)) {
            chapterRatios.set(idx, en.isIntersecting ? en.intersectionRatio : 0);
          }
        });
        if (isDeckMode) return;
        let bestIdx = -1;
        let bestRatio = 0;
        chapterRatios.forEach((ratio, idx) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestIdx = idx;
          }
        });
        if (bestIdx >= 0 && bestIdx !== currentSlide) {
          currentSlide = bestIdx;
          updateNavHighlight(bestIdx);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.1, 0.35, 0.6] }
    );
    chapters.forEach((ch) => io.observe(ch));
  }

  window.addEventListener("resize", () => {
    if (isDeckMode && window.innerWidth <= 820) setDeckMode(false);
  });

  /* Interactive Figure Tabs & Toggles */
  document.querySelectorAll("[data-panel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-panel");
      const container = btn.closest(".probe-body");
      container.querySelectorAll("[data-panel]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      container.querySelectorAll(".tab-panel").forEach((p) => {
        p.classList.toggle("is-active", p.id === `panel-${target}`);
      });
      const hint = document.getElementById("feat-meta-hint");
      if (hint) hint.textContent = target === "feat-arch" ? "点击分组查看明细" : "30 dB 噪声扰动 · 570 项计算";
    });
  });

  document.querySelectorAll("[data-split-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      splitMode = btn.getAttribute("data-split-mode");
      document.querySelectorAll("[data-split-mode]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderSplitMatrix();
    });
  });

  document.querySelectorAll("[data-proto-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      protoScope = btn.getAttribute("data-proto-scope");
      document.querySelectorAll("[data-proto-scope]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderProtocolMse();
    });
  });

  document.querySelectorAll("[data-amp-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ampMode = btn.getAttribute("data-amp-mode");
      document.querySelectorAll("[data-amp-mode]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderAmplitudeChart();
    });
  });

  document.querySelectorAll("[data-cls-metric]").forEach((btn) => {
    btn.addEventListener("click", () => {
      clsMetric = btn.getAttribute("data-cls-metric");
      document.querySelectorAll("[data-cls-metric]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderClassificationChart();
    });
  });

  renderHeroPipeline();
  renderSplitMatrix();
  renderProtocolMse();
  renderClassificationChart();
  renderAmplitudeChart();
  renderFeaturesChart();
  renderStabilityChart();
  renderPredictionsChart();
  renderMechanismChart();
  renderReservoirChart();
  updateNavHighlight(0);
})();
