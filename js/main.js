(() => {
  const cfg = window.SITE || {};
  const I18N = window.I18N;
  const t = (key) => (I18N && typeof I18N.t === "function" ? I18N.t(key) : key);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const or = (v, fb) => {
    const s = (v == null ? "" : String(v)).trim();
    return s || fb;
  };

  const real = (u) => u && u !== "#";

  function applyConfigPlaceholders() {
    const forthcoming = t("forthcoming");
    document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = or(cfg.name, forthcoming)));
    document.querySelectorAll("[data-symbol]").forEach((el) => {
      const sym = or(cfg.symbol, "");
      const tick = or(cfg.ticker, "");
      el.textContent = sym || (tick ? "$" + tick : forthcoming);
    });
    document.querySelectorAll("[data-chain]").forEach((el) => {
      const raw = or(cfg.chain, "");
      if (!raw) el.textContent = forthcoming;
      else if (/^(bsc|bnb|bnb smart chain|56)$/i.test(raw)) el.textContent = "BNB Smart Chain (BSC)";
      else if (/^(ethereum|eth|mainnet|1)$/i.test(raw)) el.textContent = "Ethereum";
      else el.textContent = raw;
    });
    document.querySelectorAll("[data-supply]").forEach((el) => (el.textContent = or(cfg.supply, forthcoming)));
  }

  function applyLinks() {
    document.querySelectorAll("[data-buy]").forEach((el) => {
      if (cfg.buyUrl) el.setAttribute("href", cfg.buyUrl);
    });
    document.querySelectorAll("[data-x]").forEach((el) => el.setAttribute("href", cfg.xUrl || "#"));
    document.querySelectorAll("[data-discord]").forEach((el) => el.setAttribute("href", cfg.discordUrl || "#"));
  }

  function applyCommunitySoon() {
    const box = document.getElementById("community-cta");
    if (!box) return;
    if (!real(cfg.xUrl) && !real(cfg.discordUrl)) {
      box.innerHTML = '<span class="soon">' + t("soon") + "</span>";
    } else {
      // restore buttons if language switched after soon was injected
      if (!box.querySelector("[data-x]")) {
        box.innerHTML =
          '<a class="btn btn-fill" href="' +
          (cfg.xUrl || "#") +
          '" data-x>' +
          t("follow_x") +
          '</a><a class="btn btn-line" href="' +
          (cfg.discordUrl || "#") +
          '" data-discord>' +
          t("discord") +
          "</a>";
      } else {
        const x = box.querySelector("[data-x]");
        const d = box.querySelector("[data-discord]");
        if (x) x.textContent = t("follow_x");
        if (d) d.textContent = t("discord");
      }
    }
  }

  const contractDisplay = document.getElementById("contract-display");
  const tokenContract = document.getElementById("token-contract");
  const copyBtn = document.getElementById("copy-contract");
  const hasContract = Boolean(cfg.contract && String(cfg.contract).trim());
  const fullContract = hasContract ? String(cfg.contract).trim() : "";
  const shortContract =
    hasContract && fullContract.length > 16
      ? fullContract.slice(0, 6) + "…" + fullContract.slice(-4)
      : fullContract;

  function applyContract() {
    if (hasContract) {
      if (contractDisplay) contractDisplay.textContent = shortContract;
      if (tokenContract) {
        const link = tokenContract.querySelector("a");
        if (link && link.textContent.trim() === fullContract) {
          /* keep the explorer link rendered in the page */
        } else {
          tokenContract.textContent = fullContract;
        }
      }
      if (copyBtn) {
        copyBtn.disabled = false;
        if (copyBtn.dataset.state !== "flash") copyBtn.textContent = t("copy_contract");
      }
    } else {
      const pending = t("address_forthcoming");
      if (contractDisplay) contractDisplay.textContent = pending;
      if (tokenContract) tokenContract.textContent = pending;
      if (copyBtn) {
        copyBtn.disabled = true;
        copyBtn.textContent = t("copy_contract");
      }
    }
  }

  if (copyBtn && hasContract) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(fullContract);
        copyBtn.dataset.state = "flash";
        copyBtn.textContent = t("copied");
        setTimeout(() => {
          copyBtn.dataset.state = "";
          copyBtn.textContent = t("copy_contract");
        }, 1400);
      } catch (_) {
        copyBtn.dataset.state = "flash";
        copyBtn.textContent = t("copy_failed");
        setTimeout(() => {
          copyBtn.dataset.state = "";
          copyBtn.textContent = t("copy_contract");
        }, 1400);
      }
    });
  }

  /* Launch countdown — target 2027-01-07 14:00 UTC = 9:00 AM US Eastern (EST) = 22:00 Beijing. Display only; never changes trading state. */
  (function launchCountdown() {
    const box = document.getElementById("countdown-box");
    if (!box) return;
    const TARGET = Date.parse(box.dataset.target || "2027-01-07T14:00:00Z");
    const ids = { d: "cd-days", h: "cd-hours", m: "cd-mins", s: "cd-secs" };
    const units = box.querySelector(".cd-units");
    const ended = document.getElementById("cd-ended");
    const pad = (n) => String(n).padStart(2, "0");
    let timer = null;
    function tick() {
      const left = TARGET - Date.now();
      if (!(left > 0)) {
        box.classList.add("is-ended");
        if (units) units.hidden = true;
        if (ended) ended.hidden = false;
        if (timer) { clearInterval(timer); timer = null; }
        return;
      }
      const total = Math.floor(left / 1000);
      const vals = {
        d: Math.floor(total / 86400),
        h: Math.floor((total % 86400) / 3600),
        m: Math.floor((total % 3600) / 60),
        s: total % 60,
      };
      Object.keys(ids).forEach((k) => {
        const el = document.getElementById(ids[k]);
        const v = k === "d" ? String(vals[k]).padStart(2, "0") : pad(vals[k]);
        if (el && el.textContent !== v) el.textContent = v;
      });
    }
    tick();
    if (!box.classList.contains("is-ended")) timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") tick();
    });
  })();

  applyConfigPlaceholders();
  applyLinks();
  applyCommunitySoon();
  applyContract();

  const header = document.querySelector(".site-header");
  const onScrollHeader = () => header && header.classList.toggle("scrolled", window.scrollY > 14);
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  const burger = document.querySelector(".burger");
  const drawer = document.getElementById("drawer");
  if (burger && drawer) {
    burger.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    drawer.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        drawer.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      })
    );
  }

  // scroll reveals
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (reduce) {
    reveals.forEach((el) => el.classList.add("in"));
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // loop highlight — labels always pulled from current language
  const loopItems = Array.from(document.querySelectorAll(".loop-steps li"));
  const cycleLabel = document.getElementById("cycle-label");
  const cycleBar = document.getElementById("cycle-bar");
  const stanceEl = document.getElementById("stance");
  const cycleKeys = ["cycle_observe", "cycle_decide", "cycle_publish", "cycle_record"];
  const stanceKeys = ["stance_observe", "stance_hold", "stance_publish", "stance_record"];
  let loopIdx = 0;
  const setLoop = (i) => {
    loopIdx = i % 4;
    loopItems.forEach((li, n) => li.classList.toggle("active", n === loopIdx));
    if (cycleLabel) cycleLabel.textContent = t(cycleKeys[loopIdx]);
    if (cycleBar) cycleBar.style.marginLeft = loopIdx * 25 + "%";
    if (stanceEl) stanceEl.textContent = t(stanceKeys[loopIdx]);
  };
  setLoop(0);
  if (!reduce && loopItems.length) setInterval(() => setLoop(loopIdx + 1), 2200);

  // signal log — messages from i18n so language sticks
  const logEl = document.getElementById("live-log");
  const logMeta = [
    { t: "03:00:04", key: "log_1", c: "ok" },
    { t: "03:00:12", key: "log_2", c: "" },
    { t: "03:00:28", key: "log_3", c: "" },
    { t: "03:00:41", key: "log_4", c: "" },
    { t: "03:00:55", key: "log_5", c: "ok" },
    { t: "03:01:10", key: "log_6", c: "" },
    { t: "03:01:26", key: "log_7", c: "" },
    { t: "03:01:48", key: "log_8", c: "ok" },
    { t: "03:02:05", key: "log_9", c: "ok" },
  ];
  let logCount = 0;
  const renderLog = (n) => {
    if (!logEl) return;
    logCount = n;
    logEl.innerHTML = logMeta
      .slice(0, n)
      .map((r) => '<span class="ts">[' + r.t + ']</span> <span class="' + r.c + '">' + t(r.key) + "</span>")
      .join("\n");
  };
  if (logEl) {
    if (reduce) renderLog(logMeta.length);
    else {
      let i = 0;
      renderLog(0);
      const tick = () => {
        i = Math.min(i + 1, logMeta.length);
        renderLog(i);
        if (i < logMeta.length) setTimeout(tick, 600 + Math.random() * 500);
        else
          setTimeout(() => {
            i = 0;
            renderLog(0);
            tick();
          }, 2800);
      };
      setTimeout(tick, 350);
    }
  }

  // When language changes: refresh all dynamic strings without resetting to English
  window.addEventListener("site:lang", () => {
    applyConfigPlaceholders();
    applyCommunitySoon();
    applyContract();
    setLoop(loopIdx);
    if (logEl) renderLog(logCount || (reduce ? logMeta.length : logCount));
  });


  /* =========================================================
     Motion field — page-wide ambient + hero agent core
     ========================================================= */
  const canvas = document.getElementById("field");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, heroH = 0;
  let scrollY = 0, heroIntensity = 1;
  let mx = 0.72, my = 0.42, tx = 0.72, ty = 0.42;
  let nodes = [], ribbons = [], sparks = [], pulses = [];
  let dust = [], stars = [], links = [], aurora = [], glows = [];
  let running = true;
  const t0 = performance.now();
  const isMobile = () => w < 720;

  // mobile core anchor, in CSS pixels, measured from the gap above the eyebrow
  let mobileAnchor = null;

  function layoutMobileCore() {
    if (!isMobile()) { mobileAnchor = null; return; }
    const header = document.querySelector(".site-header");
    const eyebrow = document.querySelector(".hero .eyebrow");
    const headerBottom = header ? header.getBoundingClientRect().bottom : 72;
    const eyebrowTop = eyebrow ? eyebrow.getBoundingClientRect().top + (window.scrollY || 0) : h * 0.26;
    const gapTop = headerBottom + 8;
    const gapBottom = eyebrowTop - 10;
    const gap = Math.max(36, gapBottom - gapTop);
    // sphere plus corona should sit inside the gap
    const coreR = Math.max(14, Math.min(w * 0.085, gap * 0.30, 32));
    const cy = (gapTop + gapBottom) / 2;
    const cx = w - coreR * 2.4 - 14;
    mobileAnchor = { cx: Math.max(w * 0.55, cx), cy, coreR, gap };
  }

  function placeCoreDefaults() {
    if (isMobile()) {
      layoutMobileCore();
      if (mobileAnchor) {
        mx = mobileAnchor.cx / w;
        my = mobileAnchor.cy / h;
        tx = mx; ty = my;
      }
    } else {
      mobileAnchor = null;
      tx = 0.72; ty = 0.42;
      mx = 0.72; my = 0.42;
    }
  }

  function seed() {
    const area = w * h;
    // HERO density — match or exceed review-v5
    const nodeN = reduce ? 80 : isMobile() ? 150 : Math.floor(area / 5200) + 180;
    const ribbonN = reduce ? 5 : isMobile() ? 7 : 10;
    const sparkN = reduce ? 20 : isMobile() ? 32 : 48;
    const pulseN = reduce ? 8 : isMobile() ? 14 : 22;

    nodes = Array.from({ length: nodeN }, (_, i) => ({
      a: Math.random() * Math.PI * 2,
      r: 0.12 + Math.random() * 0.88,
      speed: 0.15 + Math.random() * 0.75,
      size: 0.7 + Math.random() * 2.8,
      layer: i % 3,
      bright: Math.random() > 0.72,
    }));
    ribbons = Array.from({ length: ribbonN }, (_, i) => ({
      phase: Math.random() * Math.PI * 2,
      amp: 26 + Math.random() * 54,
      y: 0.2 + i * (0.65 / ribbonN),
      w: 1.15 + Math.random() * 1.9,
      speed: 0.32 + Math.random() * 0.48,
    }));
    sparks = Array.from({ length: sparkN }, () => ({
      a: Math.random() * Math.PI * 2,
      len: 0.22 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      w: 0.85 + Math.random() * 2.1,
    }));
    pulses = Array.from({ length: pulseN }, () => ({
      a: Math.random() * Math.PI * 2,
      p: Math.random(),
      speed: 0.4 + Math.random() * 0.65,
      w: 1.3 + Math.random() * 1.8,
    }));

    // PAGE ambient — clearly visible below fold
    const dustN = reduce ? 60 : isMobile() ? 110 : 200;
    const starN = reduce ? 45 : isMobile() ? 90 : 150;
    const linkN = reduce ? 24 : isMobile() ? 42 : 70;
    const auroraN = reduce ? 5 : isMobile() ? 6 : 9;
    const glowN = reduce ? 3 : isMobile() ? 4 : 5;

    dust = Array.from({ length: dustN }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.2 + Math.random() * 0.8,
      s: 0.6 + Math.random() * 1.8,
      tw: Math.random() * Math.PI * 2,
      drift: 0.008 + Math.random() * 0.03,
    }));
    stars = Array.from({ length: starN }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.9 + Math.random() * 2.4,
      tw: Math.random() * Math.PI * 2,
      bright: Math.random() > 0.65,
      id: i,
    }));
    links = [];
    for (let i = 0; i < linkN; i++) {
      const a = (Math.random() * starN) | 0;
      let b = (Math.random() * starN) | 0;
      if (b === a) b = (b + 1) % starN;
      links.push({ a, b, phase: Math.random() * Math.PI * 2, u: Math.random() });
    }
    aurora = Array.from({ length: auroraN }, (_, i) => ({
      phase: Math.random() * Math.PI * 2,
      amp: 40 + Math.random() * 70,
      y: 0.12 + i * (0.8 / auroraN),
      w: 1.6 + Math.random() * 2.4,
      speed: 0.18 + Math.random() * 0.28,
      alpha: 0.18 + Math.random() * 0.12,
    }));
    glows = Array.from({ length: glowN }, (_, i) => ({
      x: 0.15 + (i / glowN) * 0.7 + Math.random() * 0.1,
      y: 0.2 + Math.random() * 0.6,
      r: 0.18 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
      speed: 0.08 + Math.random() * 0.12,
      hue: i % 2 === 0 ? 0 : 1,
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 2);
    w = Math.max(1, window.innerWidth);
    h = Math.max(1, window.innerHeight);
    const hero = document.getElementById("hero");
    heroH = hero ? hero.offsetHeight : h;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    placeCoreDefaults();
    seed();
  }

  function drawPageAmbient(t, calm) {
    // calm: 0 in hero (still draw base), 1 fully below fold — both should look alive
    const live = 0.28 + calm * 0.72;

    // soft moving section glows
    glows.forEach((g, i) => {
      const gx = w * (g.x + 0.04 * Math.sin(t * g.speed + g.phase));
      const gy = h * (g.y + 0.05 * Math.cos(t * g.speed * 0.9 + g.phase));
      const rr = Math.min(w, h) * g.r;
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, rr);
      const a = (0.16 + calm * 0.14) * live;
      if (g.hue === 0) {
        gr.addColorStop(0, "rgba(120,145,255," + a + ")");
        gr.addColorStop(0.5, "rgba(80,100,200," + (a * 0.35) + ")");
      } else {
        gr.addColorStop(0, "rgba(180,150,255," + (a * 0.9) + ")");
        gr.addColorStop(0.5, "rgba(120,100,200," + (a * 0.3) + ")");
      }
      gr.addColorStop(1, "rgba(5,5,10,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(gx, gy, rr, 0, Math.PI * 2);
      ctx.fill();
    });

    // aurora / light ribbons — always visible
    aurora.forEach((rb, i) => {
      ctx.beginPath();
      const y0 = h * rb.y + Math.sin(t * rb.speed + rb.phase) * 18 - scrollY * 0.04 * (0.4 + (i % 3) * 0.2);
      for (let x = 0; x <= w; x += 9) {
        const y =
          y0 +
          Math.sin(x * 0.0065 + t * rb.speed + rb.phase) * rb.amp +
          Math.sin(x * 0.016 - t * 0.45 + i) * (rb.amp * 0.28);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const fade = ctx.createLinearGradient(0, 0, w, 0);
      const a = rb.alpha * live;
      fade.addColorStop(0, "rgba(139,156,255,0)");
      fade.addColorStop(0.25, "rgba(160,175,255," + a + ")");
      fade.addColorStop(0.55, "rgba(201,184,255," + (a * 0.85) + ")");
      fade.addColorStop(0.8, "rgba(140,160,255," + (a * 0.5) + ")");
      fade.addColorStop(1, "rgba(139,156,255,0)");
      ctx.strokeStyle = fade;
      ctx.lineWidth = rb.w;
      ctx.stroke();
      // soft under-glow stroke
      ctx.strokeStyle = "rgba(139,156,255," + (a * 0.4) + ")";
      ctx.lineWidth = rb.w * 3;
      ctx.stroke();
    });

    // drifting dust with depth / parallax
    const par = scrollY * 0.05;
    dust.forEach((p) => {
      const x = ((p.x + t * p.drift * 0.015) % 1) * w;
      const y = ((p.y * h - par * p.z) % h + h) % h;
      const tw = reduce ? 0.7 : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.6 + p.tw));
      const a = (0.3 + p.z * 0.3) * tw * live;
      ctx.fillStyle = "rgba(200,205,245," + a + ")";
      ctx.beginPath();
      ctx.arc(x, y, p.s * (0.6 + p.z * 0.5), 0, Math.PI * 2);
      ctx.fill();
    });

    // constellation stars + links
    const pos = stars.map((s) => {
      const y = ((s.y * h - par * 0.35) % h + h) % h;
      return { x: s.x * w, y: y, s: s };
    });
    links.forEach((L) => {
      const A = pos[L.a];
      const B = pos[L.b];
      if (!A || !B) return;
      const dx = A.x - B.x, dy = A.y - B.y;
      const dist = Math.hypot(dx, dy);
      const maxD = Math.min(w, h) * 0.36;
      if (dist > maxD) return;
      const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.05 + L.phase));
      const a = (0.14 + calm * 0.12) * pulse * (1 - dist / maxD) * live;
      ctx.strokeStyle = "rgba(170,185,255," + a + ")";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
      if (!reduce) {
        const u = (t * 0.12 + L.u) % 1;
        const gx = A.x + (B.x - A.x) * u;
        const gy = A.y + (B.y - A.y) * u;
        ctx.fillStyle = "rgba(235,230,255," + (0.45 * pulse * live) + ")";
        ctx.beginPath();
        ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    pos.forEach(({ x, y, s }) => {
      const tw = reduce ? 1 : 0.5 + 0.5 * Math.sin(t * 2.2 + s.tw);
      const a = (s.bright ? 0.9 : 0.5) * tw * live;
      ctx.fillStyle = s.bright ? "rgba(235,230,255," + a + ")" : "rgba(175,185,245," + a + ")";
      ctx.beginPath();
      ctx.arc(x, y, s.s * (s.bright ? 1.25 : 1), 0, Math.PI * 2);
      ctx.fill();
      if (s.bright) {
        ctx.fillStyle = "rgba(180,190,255," + (0.18 * tw * live) + ")";
        ctx.beginPath();
        ctx.arc(x, y, s.s * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function drawHeroField(t, intensity) {
    if (intensity < 0.02) return;
    const mobileCore = isMobile() && mobileAnchor;
    const cx = mobileCore ? mobileAnchor.cx : w * mx;
    const cy = (mobileCore ? mobileAnchor.cy : h * my) - scrollY * 0.08;
    const R = mobileCore
      ? Math.min(w * 0.62, Math.max(mobileAnchor.gap * 1.15, 120))
      : Math.min(w, h) * 0.44;

    // deep outer glow
    let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.65);
    g.addColorStop(0, "rgba(210,200,255," + (0.58 * intensity) + ")");
    g.addColorStop(0.22, "rgba(120,145,255," + (0.36 * intensity) + ")");
    g.addColorStop(0.5, "rgba(80,100,220," + (0.12 * intensity) + ")");
    g.addColorStop(1, "rgba(5,5,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // secondary bloom
    g = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 1.1);
    g.addColorStop(0, "rgba(255,255,255," + (0.1 * intensity) + ")");
    g.addColorStop(0.45, "rgba(160,170,255," + (0.08 * intensity) + ")");
    g.addColorStop(1, "rgba(5,5,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.1, 0, Math.PI * 2);
    ctx.fill();

    // flowing ribbons near hero
    ribbons.forEach((rb, i) => {
      ctx.beginPath();
      const y0 = h * rb.y + Math.sin(t * rb.speed + rb.phase) * 12 - scrollY * 0.03;
      for (let x = 0; x <= w; x += 8) {
        const y =
          y0 +
          Math.sin(x * 0.008 + t * rb.speed + rb.phase) * rb.amp +
          Math.sin(x * 0.02 - t * 0.6 + i) * (rb.amp * 0.25);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const fade = ctx.createLinearGradient(0, 0, w, 0);
      fade.addColorStop(0, "rgba(139,156,255,0)");
      fade.addColorStop(0.35, "rgba(160,175,255," + ((0.2 + i * 0.02) * intensity) + ")");
      fade.addColorStop(0.7, "rgba(201,184,255," + (0.14 * intensity) + ")");
      fade.addColorStop(1, "rgba(139,156,255,0)");
      ctx.strokeStyle = fade;
      ctx.lineWidth = rb.w;
      ctx.stroke();
    });

    // dense radial filaments
    sparks.forEach((s, i) => {
      const ang = s.a + t * (0.2 + (i % 5) * 0.03) * (reduce ? 0.2 : 1);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + s.phase);
      const x1 = cx + Math.cos(ang) * R * 0.1;
      const y1 = cy + Math.sin(ang) * R * 0.1;
      const x2 = cx + Math.cos(ang) * R * (0.55 + s.len * pulse);
      const y2 = cy + Math.sin(ang) * R * (0.55 + s.len * pulse);
      const lg = ctx.createLinearGradient(x1, y1, x2, y2);
      lg.addColorStop(0, "rgba(255,255,255," + (0.75 * intensity) + ")");
      lg.addColorStop(0.35, "rgba(180,190,255," + (0.62 * pulse * intensity) + ")");
      lg.addColorStop(1, "rgba(139,156,255,0)");
      ctx.strokeStyle = lg;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // secondary dense short spokes near core (review-v5 radial burst)
    for (let i = 0; i < (reduce ? 18 : isMobile() ? 28 : 40); i++) {
      const ang = (i / 40) * Math.PI * 2 + t * 0.08;
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.8 + i);
      const x1 = cx + Math.cos(ang) * R * 0.08;
      const y1 = cy + Math.sin(ang) * R * 0.08;
      const x2 = cx + Math.cos(ang) * R * (0.22 + 0.2 * pulse);
      const y2 = cy + Math.sin(ang) * R * (0.22 + 0.2 * pulse);
      const lg = ctx.createLinearGradient(x1, y1, x2, y2);
      lg.addColorStop(0, "rgba(255,255,255," + (0.7 * intensity) + ")");
      lg.addColorStop(1, "rgba(160,175,255,0)");
      ctx.strokeStyle = lg;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // traveling pulses along filaments
    if (!reduce) {
      pulses.forEach((p) => {
        p.p = (p.p + p.speed * 0.009) % 1;
        const ang = p.a + t * 0.15;
        const dist = R * (0.12 + p.p * 0.85);
        const x = cx + Math.cos(ang) * dist;
        const y = cy + Math.sin(ang) * dist;
        const fade = Math.sin(p.p * Math.PI) * intensity;
        g = ctx.createRadialGradient(x, y, 0, x, y, 7 + p.w * 2);
        g.addColorStop(0, "rgba(255,255,255," + (0.85 * fade) + ")");
        g.addColorStop(0.35, "rgba(180,190,255," + (0.4 * fade) + ")");
        g.addColorStop(1, "rgba(139,156,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 7 + p.w * 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // layered orbital rings — denser than v2
    const ringN = reduce ? 5 : 8;
    for (let i = 0; i < ringN; i++) {
      const spin = t * (0.16 + i * 0.045) * (reduce ? 0.12 : 1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(spin + i * 0.62);
      ctx.strokeStyle = "rgba(200,190,255," + ((0.32 - i * 0.028) * intensity) + ")";
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * (0.28 + i * 0.1), R * (0.16 + i * 0.058), 0, 0, Math.PI * 2);
      ctx.stroke();
      // dashed companion
      if (i % 2 === 0) {
        ctx.setLineDash([4, 7]);
        ctx.strokeStyle = "rgba(160,175,255," + (0.14 * intensity) + ")";
        ctx.beginPath();
        ctx.ellipse(0, 0, R * (0.31 + i * 0.1), R * (0.18 + i * 0.058), 0.25, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // bright bead + trail
      const ang = spin * 2.1 + i;
      const bx = Math.cos(ang) * R * (0.28 + i * 0.1);
      const by = Math.sin(ang) * R * (0.16 + i * 0.058);
      ctx.fillStyle = "rgba(238,240,255," + (0.95 * intensity) + ")";
      ctx.shadowColor = "rgba(180,190,255," + (0.9 * intensity) + ")";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      const ang2 = ang - 0.28;
      const ang3 = ang - 0.55;
      ctx.fillStyle = "rgba(180,190,255," + (0.4 * intensity) + ")";
      ctx.beginPath();
      ctx.arc(Math.cos(ang2) * R * (0.28 + i * 0.1), Math.sin(ang2) * R * (0.16 + i * 0.058), 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(160,175,255," + (0.2 * intensity) + ")";
      ctx.beginPath();
      ctx.arc(Math.cos(ang3) * R * (0.28 + i * 0.1), Math.sin(ang3) * R * (0.16 + i * 0.058), 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // dense orbiting nodes + links (review-v5 density+)
    nodes.forEach((n) => {
      const ang = n.a + t * n.speed * (reduce ? 0.15 : 0.55);
      const rr = R * (0.32 + n.r * 0.72);
      const x = cx + Math.cos(ang) * rr * (1 + n.layer * 0.04);
      const y = cy + Math.sin(ang) * rr * (0.76 + n.layer * 0.06);
      const tw = reduce ? 1 : 0.55 + 0.45 * Math.sin(t * 2.5 + n.a);

      if (n.bright || n.layer === 0) {
        const lg = ctx.createLinearGradient(cx, cy, x, y);
        lg.addColorStop(0, "rgba(200,190,255," + (0.38 * intensity) + ")");
        lg.addColorStop(1, "rgba(139,156,255,0)");
        ctx.strokeStyle = lg;
        ctx.lineWidth = n.bright ? 1.25 : 0.7;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      ctx.fillStyle = n.bright
        ? "rgba(230,225,255," + (0.9 * tw * intensity) + ")"
        : "rgba(180,190,255," + (0.5 * tw * intensity) + ")";
      ctx.beginPath();
      ctx.arc(x, y, n.size * (n.bright ? 1.4 : 1), 0, Math.PI * 2);
      ctx.fill();
    });

    // FOCAL CORE — richer corona
    const coreR = mobileCore ? mobileAnchor.coreR : Math.min(w, h) * 0.085;
    g = ctx.createRadialGradient(cx, cy + coreR * 0.3, coreR * 0.2, cx, cy, coreR * 2.5);
    g.addColorStop(0, "rgba(20,22,40," + (0.9 * intensity) + ")");
    g.addColorStop(1, "rgba(5,5,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 2.5, 0, Math.PI * 2);
    ctx.fill();

    const breath = 0.5 + 0.5 * Math.sin(t * 2.35);
    for (let i = 0; i < 4; i++) {
      const rr = coreR * (1.22 + i * 0.22 + breath * 0.07);
      ctx.strokeStyle = "rgba(200,190,255," + ((0.32 - i * 0.055) * intensity * (0.65 + breath * 0.35)) + ")";
      ctx.lineWidth = 1.6 - i * 0.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = intensity;
    g = ctx.createRadialGradient(cx - coreR * 0.35, cy - coreR * 0.4, coreR * 0.08, cx, cy, coreR);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.18, "#e2e0ff");
    g.addColorStop(0.4, "#8b9cff");
    g.addColorStop(0.72, "#3a3f8a");
    g.addColorStop(1, "#12122a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(255,255,255," + (0.6 * intensity) + ")";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR - 0.5, -1.1, 0.5);
    ctx.stroke();

    g = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 0.55);
    g.addColorStop(0, "rgba(255,255,255," + ((0.55 + breath * 0.3) * intensity) + ")");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255," + (0.28 * intensity) + ")";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 0.52, t * 0.85, t * 0.85 + Math.PI * 1.25);
    ctx.stroke();
  }

  function draw(now) {
    if (!running && !reduce) return;
    const t = (now - t0) / 1000;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;

    const fadeStart = heroH * 0.25;
    const fadeEnd = heroH * 0.92;
    const raw = 1 - (scrollY - fadeStart) / Math.max(1, fadeEnd - fadeStart);
    heroIntensity = Math.max(0, Math.min(1, raw));
    const calm = 1 - heroIntensity;

    ctx.fillStyle = "#05050a";
    ctx.fillRect(0, 0, w, h);

    drawPageAmbient(t, calm);
    drawHeroField(t, heroIntensity);

    // light vignette — don't kill ambient
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.42, h * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vig.addColorStop(0, "rgba(5,5,10,0)");
    vig.addColorStop(1, "rgba(5,5,10,0.28)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    if (!reduce) requestAnimationFrame(draw);
  }

  resize();
  draw(performance.now());
  window.addEventListener("resize", () => {
    resize();
    if (reduce) draw(performance.now());
  });
  window.addEventListener(
    "scroll",
    () => {
      scrollY = window.scrollY || 0;
      if (reduce) draw(performance.now());
    },
    { passive: true }
  );
  document.addEventListener("visibilitychange", () => {
    running = document.visibilityState === "visible";
    if (running && !reduce) requestAnimationFrame(draw);
  });
  if (!reduce) {
    window.addEventListener(
      "pointermove",
      (e) => {
        if (isMobile()) {
          // mobile: pointer must not drag the core onto text or stats
          return;
        } else {
          tx = 0.55 + (e.clientX / Math.max(1, w)) * 0.35;
          ty = 0.28 + (e.clientY / Math.max(1, h)) * 0.35;
        }
      },
      { passive: true }
    );
  }
})();
