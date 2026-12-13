(() => {
  const cfg = window.SITE || {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const or = (v, fb) => {
    const s = (v == null ? "" : String(v)).trim();
    return s || fb;
  };
  document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = or(cfg.name, "Forthcoming")));
  document.querySelectorAll("[data-symbol]").forEach((el) => {
    const sym = or(cfg.symbol, "");
    const tick = or(cfg.ticker, "");
    el.textContent = sym || (tick ? "$" + tick : "Forthcoming");
  });
  document.querySelectorAll("[data-chain]").forEach((el) => (el.textContent = or(cfg.chain, "Forthcoming")));
  document.querySelectorAll("[data-supply]").forEach((el) => (el.textContent = or(cfg.supply, "Forthcoming")));
  document.querySelectorAll("[data-buy]").forEach((el) => { if (cfg.buyUrl) el.setAttribute("href", cfg.buyUrl); });
  document.querySelectorAll("[data-x]").forEach((el) => el.setAttribute("href", cfg.xUrl || "#"));
  document.querySelectorAll("[data-telegram]").forEach((el) => el.setAttribute("href", cfg.telegramUrl || "#"));
  const real = (u) => u && u !== "#";
  if (!real(cfg.xUrl) && !real(cfg.telegramUrl)) {
    const box = document.getElementById("community-cta");
    if (box) box.innerHTML = '<span class="soon">X and Telegram open at launch</span>';
  }

  const contractDisplay = document.getElementById("contract-display");
  const tokenContract = document.getElementById("token-contract");
  const copyBtn = document.getElementById("copy-contract");
  const hasContract = Boolean(cfg.contract && String(cfg.contract).trim());
  if (hasContract) {
    const full = String(cfg.contract).trim();
    const short = full.length > 16 ? full.slice(0, 6) + "…" + full.slice(-4) : full;
    if (contractDisplay) contractDisplay.textContent = short;
    if (tokenContract) tokenContract.textContent = full;
    if (copyBtn) {
      copyBtn.disabled = false;
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(full);
          copyBtn.textContent = "Copied";
          setTimeout(() => (copyBtn.textContent = "Copy contract"), 1400);
        } catch (_) {
          copyBtn.textContent = "Failed";
          setTimeout(() => (copyBtn.textContent = "Copy contract"), 1400);
        }
      });
    }
  } else {
    if (contractDisplay) contractDisplay.textContent = "Address forthcoming";
    if (tokenContract) tokenContract.textContent = "Address forthcoming";
    if (copyBtn) copyBtn.disabled = true;
  }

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

  // loop highlight
  const loopItems = Array.from(document.querySelectorAll(".loop-steps li"));
  const cycleLabel = document.getElementById("cycle-label");
  const cycleBar = document.getElementById("cycle-bar");
  const stanceEl = document.getElementById("stance");
  const names = ["Observe", "Decide", "Publish", "Record"];
  const stances = ["Observe", "Hold", "Publish", "Record"];
  let loopIdx = 0;
  const setLoop = (i) => {
    loopIdx = i % 4;
    loopItems.forEach((li, n) => li.classList.toggle("active", n === loopIdx));
    if (cycleLabel) cycleLabel.textContent = names[loopIdx];
    if (cycleBar) cycleBar.style.marginLeft = (loopIdx * 25) + '%';
    if (stanceEl) stanceEl.textContent = stances[loopIdx];
  };
  setLoop(0);
  if (!reduce && loopItems.length) setInterval(() => setLoop(loopIdx + 1), 2200);

  // signal log
  const logEl = document.getElementById("live-log");
  const lines = [
    { t: "03:00:04", m: "boot · memory map ok", c: "ok" },
    { t: "03:00:12", m: "scanned 1,204 posts · sentiment: curious", c: "" },
    { t: "03:00:28", m: "ranked narratives · velocity rising", c: "" },
    { t: "03:00:41", m: "drafted dispatch #041 · holding window", c: "" },
    { t: "03:00:55", m: "published dispatch #041", c: "ok" },
    { t: "03:01:10", m: "treasury check · stance: observe", c: "" },
    { t: "03:01:26", m: "funding pressure flagged · no action", c: "" },
    { t: "03:01:48", m: "memory write · cycle sealed", c: "ok" },
    { t: "03:02:05", m: "heartbeat · online", c: "ok" },
  ];
  const renderLog = (n) => {
    if (!logEl) return;
    logEl.innerHTML = lines
      .slice(0, n)
      .map((r) => `<span class="ts">[${r.t}]</span> <span class="${r.c}">${r.m}</span>`)
      .join("\n");
  };
  if (logEl) {
    if (reduce) renderLog(lines.length);
    else {
      let i = 0;
      renderLog(0);
      const tick = () => {
        i = Math.min(i + 1, lines.length);
        renderLog(i);
        if (i < lines.length) setTimeout(tick, 600 + Math.random() * 500);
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

  /* =========================================================
     Motion-graphic agent mind — dense luminous field + focal core
     ========================================================= */
  const canvas = document.getElementById("field");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  let nodes = [];
  let ribbons = [];
  let sparks = [];
  let scrollY = 0;
  let mx = 0.7, my = 0.42, tx = 0.7, ty = 0.42;
  const t0 = performance.now();

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, window.innerWidth);
    h = Math.max(1, window.innerHeight);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = reduce ? 70 : Math.floor((w * h) / 7500) + 110;
    nodes = Array.from({ length: count }, (_, i) => ({
      a: Math.random() * Math.PI * 2,
      r: 0.15 + Math.random() * 0.85,
      speed: 0.15 + Math.random() * 0.7,
      size: 0.8 + Math.random() * 2.6,
      layer: i % 3,
      bright: Math.random() > 0.75,
    }));
    ribbons = Array.from({ length: reduce ? 4 : 7 }, (_, i) => ({
      phase: Math.random() * Math.PI * 2,
      amp: 28 + Math.random() * 50,
      y: 0.25 + i * 0.1,
      w: 1.2 + Math.random() * 1.8,
      speed: 0.35 + Math.random() * 0.45,
    }));
    sparks = Array.from({ length: reduce ? 12 : 28 }, () => ({
      a: Math.random() * Math.PI * 2,
      len: 0.2 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      w: 0.8 + Math.random() * 2,
    }));
  }

  function draw(now) {
    const t = (now - t0) / 1000;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    const par = scrollY * 0.06;

    // void
    ctx.fillStyle = "#05050a";
    ctx.fillRect(0, 0, w, h);

    const cx = w * mx;
    const cy = h * my - par * 0.4;
    const R = Math.min(w, h) * 0.42;

    // deep outer glow
    let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.55);
    g.addColorStop(0, "rgba(200,190,255,0.5)");
    g.addColorStop(0.25, "rgba(120,145,255,0.28)");
    g.addColorStop(0.55, "rgba(80,100,220,0.1)");
    g.addColorStop(1, "rgba(5,5,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // flowing ribbons (data streams)
    ribbons.forEach((rb, i) => {
      ctx.beginPath();
      const y0 = h * rb.y + Math.sin(t * rb.speed + rb.phase) * 12 - par * 0.2;
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + Math.sin(x * 0.008 + t * rb.speed + rb.phase) * rb.amp
          + Math.sin(x * 0.02 - t * 0.6 + i) * (rb.amp * 0.25);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const fade = ctx.createLinearGradient(0, 0, w, 0);
      fade.addColorStop(0, "rgba(139,156,255,0)");
      fade.addColorStop(0.35, `rgba(160,175,255,${0.18 + i * 0.02})`);
      fade.addColorStop(0.7, `rgba(201,184,255,${0.12})`);
      fade.addColorStop(1, "rgba(139,156,255,0)");
      ctx.strokeStyle = fade;
      ctx.lineWidth = rb.w;
      ctx.stroke();
    });

    // radial energy filaments from core
    sparks.forEach((s, i) => {
      const ang = s.a + t * (0.2 + (i % 5) * 0.03);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + s.phase);
      const x1 = cx + Math.cos(ang) * R * 0.12;
      const y1 = cy + Math.sin(ang) * R * 0.12;
      const x2 = cx + Math.cos(ang) * R * (0.45 + s.len * pulse);
      const y2 = cy + Math.sin(ang) * R * (0.45 + s.len * pulse);
      const lg = ctx.createLinearGradient(x1, y1, x2, y2);
      lg.addColorStop(0, "rgba(255,255,255,0.55)");
      lg.addColorStop(0.4, `rgba(180,190,255,${0.45 * pulse})`);
      lg.addColorStop(1, "rgba(139,156,255,0)");
      ctx.strokeStyle = lg;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // orbital rings — bold
    for (let i = 0; i < 5; i++) {
      const spin = t * (0.18 + i * 0.05) * (reduce ? 0.12 : 1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(spin + i * 0.7);
      ctx.strokeStyle = `rgba(200,190,255,${0.28 - i * 0.03})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * (0.32 + i * 0.12), R * (0.18 + i * 0.07), 0, 0, Math.PI * 2);
      ctx.stroke();
      // bead
      const ang = spin * 2 + i;
      const bx = Math.cos(ang) * R * (0.32 + i * 0.12);
      const by = Math.sin(ang) * R * (0.18 + i * 0.07);
      ctx.fillStyle = "#eef0ff";
      ctx.shadowColor = "rgba(180,190,255,0.9)";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // orbiting nodes + links toward core
    nodes.forEach((n) => {
      const ang = n.a + t * n.speed * (reduce ? 0.15 : 0.55);
      const rr = R * (0.35 + n.r * 0.7);
      const x = cx + Math.cos(ang) * rr * (1 + n.layer * 0.04);
      const y = cy + Math.sin(ang) * rr * (0.78 + n.layer * 0.06);
      const tw = reduce ? 1 : 0.55 + 0.45 * Math.sin(t * 2.5 + n.a);

      // link to core
      if (n.bright || n.layer === 0) {
        const lg = ctx.createLinearGradient(cx, cy, x, y);
        lg.addColorStop(0, "rgba(200,190,255,0.35)");
        lg.addColorStop(1, "rgba(139,156,255,0)");
        ctx.strokeStyle = lg;
        ctx.lineWidth = n.bright ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      ctx.fillStyle = n.bright
        ? `rgba(230,225,255,${0.85 * tw})`
        : `rgba(180,190,255,${0.45 * tw})`;
      ctx.beginPath();
      ctx.arc(x, y, n.size * (n.bright ? 1.35 : 1), 0, Math.PI * 2);
      ctx.fill();
    });

    // FOCAL CORE — solid luminous agent object
    const coreR = Math.min(w, h) * 0.085;
    // dark pedestal disc
    g = ctx.createRadialGradient(cx, cy + coreR * 0.3, coreR * 0.2, cx, cy, coreR * 2.2);
    g.addColorStop(0, "rgba(20,22,40,0.9)");
    g.addColorStop(1, "rgba(5,5,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // bright sphere
    g = ctx.createRadialGradient(cx - coreR * 0.35, cy - coreR * 0.4, coreR * 0.08, cx, cy, coreR);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.2, "#d8d6ff");
    g.addColorStop(0.45, "#8b9cff");
    g.addColorStop(0.75, "#3a3f8a");
    g.addColorStop(1, "#12122a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    // rim
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR - 0.5, -1.1, 0.5);
    ctx.stroke();

    // inner pulse ring
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.strokeStyle = `rgba(200,190,255,${0.25 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * (1.25 + pulse * 0.12), 0, Math.PI * 2);
    ctx.stroke();

    // hotspot flare
    g = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 0.55);
    g.addColorStop(0, `rgba(255,255,255,${0.55 + pulse * 0.25})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 0.55, 0, Math.PI * 2);
    ctx.fill();

    if (!reduce) requestAnimationFrame(draw);
  }

  resize();
  draw(performance.now());
  window.addEventListener("resize", () => {
    resize();
    if (reduce) draw(performance.now());
  });
  window.addEventListener("scroll", () => { scrollY = window.scrollY || 0; if (reduce) draw(performance.now()); }, { passive: true });
  if (!reduce) {
    window.addEventListener("pointermove", (e) => {
      tx = 0.55 + (e.clientX / Math.max(1, w)) * 0.35;
      ty = 0.28 + (e.clientY / Math.max(1, h)) * 0.35;
    }, { passive: true });
  }
})();
