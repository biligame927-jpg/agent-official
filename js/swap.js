(() => {
  const cfg = () => window.SITE || {};
  const t = (key, fallback) => {
    const I18N = window.I18N;
    if (I18N && typeof I18N.t === "function") {
      const v = I18N.t(key);
      if (v && v !== key) return v;
    }
    return fallback != null ? fallback : key;
  };

  const CHAINS = {
    bsc: {
      id: 56,
      hex: "0x38",
      key: "bsc",
      label: "BNB Smart Chain",
      short: "BSC",
      nativeSymbol: "BNB",
      wrapped: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",
      router: "0x10ED43C718714eb63d5aA57B78B54704E256024E",
      explorer: "https://bscscan.com",
      rpc: [
        "https://bsc-dataseed.binance.org",
        "https://bsc-dataseed1.binance.org",
        "https://bsc.publicnode.com",
        "https://1rpc.io/bnb",
      ],
      networkName: "BNB Chain",
      logo: "assets/tokens/bnb.png",
      tokens: [
        { id: "native", symbol: "BNB", name: "BNB", address: null, decimals: 18, isNative: true, logo: "assets/tokens/bnb.png", popular: true },
        { id: "wbnb", symbol: "WBNB", name: "Wrapped BNB", address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", decimals: 18, logo: "assets/tokens/wbnb.png", popular: true },
        { id: "usdt", symbol: "USDT", name: "Tether USD", address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18, logo: "assets/tokens/usdt.png", popular: true },
        { id: "usdc", symbol: "USDC", name: "USD Coin", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18, logo: "assets/tokens/usdc.png", popular: true },
        { id: "btcb", symbol: "BTCB", name: "BTCB Token", address: "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c", decimals: 18, logo: "assets/tokens/btcb.png", popular: true },
        { id: "eth", symbol: "ETH", name: "Ethereum Token", address: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", decimals: 18, logo: "assets/tokens/eth.png", popular: true },
      ],
    },
    ethereum: {
      id: 1,
      hex: "0x1",
      key: "ethereum",
      label: "Ethereum",
      short: "ETH",
      nativeSymbol: "ETH",
      wrapped: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      router: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
      explorer: "https://etherscan.io",
      rpc: [
        "https://ethereum.publicnode.com",
        "https://cloudflare-eth.com",
        "https://1rpc.io/eth",
      ],
      networkName: "Ethereum",
      logo: "assets/tokens/eth.png",
      tokens: [
        { id: "native", symbol: "ETH", name: "Ether", address: null, decimals: 18, isNative: true, logo: "assets/tokens/eth.png", popular: true },
        { id: "weth", symbol: "WETH", name: "Wrapped Ether", address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", decimals: 18, logo: "assets/tokens/weth.png", popular: true },
        { id: "usdt", symbol: "USDT", name: "Tether USD", address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6, logo: "assets/tokens/usdt.png", popular: true },
        { id: "usdc", symbol: "USDC", name: "USD Coin", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6, logo: "assets/tokens/usdc.png", popular: true },
      ],
    },
  };

  const ROUTER_ABI = [
    "function getAmountsOut(uint256 amountIn, address[] path) view returns (uint256[] amounts)",
    "function swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable returns (uint256[] amounts)",
    "function swapExactTokensForETH(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline) returns (uint256[] amounts)",
    "function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline) returns (uint256[] amounts)",
  ];
  const ERC20_ABI = [
    "function balanceOf(address) view returns (uint256)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
    "function name() view returns (string)",
  ];

  function resolveChain() {
    const raw = String(cfg().chain || "").trim().toLowerCase();
    if (!raw || raw === "bsc" || raw === "bnb" || raw === "bnb smart chain" || raw === "56") return CHAINS.bsc;
    if (raw === "ethereum" || raw === "eth" || raw === "mainnet" || raw === "1") return CHAINS.ethereum;
    return CHAINS.bsc;
  }

  function projectContract() {
    const c = String(cfg().contract || "").trim();
    if (!c) return "";
    try {
      return window.ethers.getAddress(c);
    } catch (_) {
      return "";
    }
  }

  function projectLabel() {
    const c = cfg();
    const name = String(c.name || "").trim();
    const tick = String(c.ticker || c.symbol || "").trim();
    if (tick) return tick.replace(/^\$/, "");
    if (name) return name;
    return "AEVON";
  }

  /* Trading for the project token is closed until SITE.tradingOpen === true. */
  function tradingClosed() {
    return cfg().tradingOpen !== true;
  }

  function isProjectSide(tok) {
    if (!tok) return false;
    if (tok.isProject) return true;
    const proj = projectContract().toLowerCase();
    return Boolean(proj && tok.address && String(tok.address).toLowerCase() === proj);
  }

  function projectTradePaused(tin, tout) {
    return tradingClosed() && Boolean(projectContract()) && (isProjectSide(tin) || isProjectSide(tout));
  }

  function closedMessage() {
    return t("swap_trading_closed", "AEVON trading is not open yet. Trading opens on January 7, 2027, 9:00 AM ET.");
  }

  function projectToken(chain) {
    const address = projectContract();
    return {
      id: "project",
      symbol: projectLabel(),
      name: projectLabel(),
      address: address || null,
      decimals: 18,
      isProject: true,
      pending: !address,
    };
  }

  /* ---------- logos ---------- */
  const AGENT_MARK =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10.5" fill="none" stroke="#8b9cff" stroke-width="1" opacity=".55"/><circle cx="16" cy="16" r="6.2" fill="none" stroke="#c9b8ff" stroke-width=".8" stroke-dasharray="2 2.4" opacity=".8"/><circle cx="16" cy="16" r="2.4" fill="#c9b8ff"/><circle cx="26.5" cy="16" r="1.3" fill="#8b9cff"/></svg>';

  function knownByAddress(chain) {
    const map = {};
    chain.tokens.forEach((tok) => {
      if (tok.address) map[tok.address.toLowerCase()] = tok;
    });
    return map;
  }

  function logoForAddress(chain, address) {
    if (!address) return "";
    const hit = knownByAddress(chain)[String(address).toLowerCase()];
    return hit && hit.logo ? hit.logo : "";
  }

  function fallbackMark(wrap, token) {
    wrap.textContent = "";
    wrap.classList.remove("tok-logo-agent");
    wrap.classList.add("tok-logo-fallback");
    const sym = String(token.symbol || "?").replace(/^\$/, "");
    wrap.textContent = sym.slice(0, 2).toUpperCase();
  }

  function agentMark(wrap, token) {
    wrap.textContent = "";
    wrap.classList.add("tok-logo-agent");
    wrap.classList.toggle("tok-logo-pending", Boolean(token && token.pending));
    wrap.innerHTML = AGENT_MARK;
  }

  function remoteLogoCandidates(chain, address) {
    if (!address) return [];
    let cs = address;
    try { cs = window.ethers.getAddress(address); } catch (_) {}
    const list = [];
    if (chain.key === "bsc") list.push("https://tokens.pancakeswap.finance/images/" + cs + ".png");
    const folder = chain.key === "bsc" ? "smartchain" : "ethereum";
    list.push("https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/" + folder + "/assets/" + cs + "/logo.png");
    return list;
  }

  /* Fill a .tok-logo wrapper: local asset → neutral project mark → remote lookup → initials. */
  function paintLogo(wrap, token, chain) {
    if (!wrap || !token) return;
    wrap.className = wrap.className.replace(/\btok-logo-(fallback|agent|pending)\b/g, "").trim();
    if (!wrap.classList.contains("tok-logo")) wrap.classList.add("tok-logo");
    const key = [chain.key, token.id, token.address || "", token.logo || "", token.pending ? 1 : 0].join("|");
    if (wrap.dataset.logoKey === key) return;
    wrap.dataset.logoKey = key;

    let local = token.logo || "";
    if (!local && token.address) local = logoForAddress(chain, token.address);
    if (local) {
      wrap.textContent = "";
      const img = document.createElement("img");
      img.alt = "";
      img.decoding = "async";
      img.src = local;
      img.addEventListener("error", () => {
        if (wrap.dataset.logoKey !== key) return;
        if (token.isProject) agentMark(wrap, token);
        else fallbackMark(wrap, token);
      });
      wrap.appendChild(img);
      return;
    }
    if (token.isProject) {
      const custom = String(cfg().logo || cfg().tokenLogo || "").trim();
      if (custom) {
        wrap.textContent = "";
        const img = document.createElement("img");
        img.alt = "";
        img.src = custom;
        img.addEventListener("error", () => agentMark(wrap, token));
        wrap.appendChild(img);
      } else {
        agentMark(wrap, token);
      }
      return;
    }
    const remote = token.address ? remoteLogoCandidates(chain, token.address) : [];
    if (!remote.length) {
      fallbackMark(wrap, token);
      return;
    }
    wrap.textContent = "";
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    let idx = 0;
    img.addEventListener("error", () => {
      if (wrap.dataset.logoKey !== key) return;
      idx += 1;
      if (idx < remote.length) img.src = remote[idx];
      else fallbackMark(wrap, token);
    });
    img.src = remote[0];
    wrap.appendChild(img);
  }

  function paintChainLogos(chain) {
    document.querySelectorAll("[data-chain-logo]").forEach((wrap) => {
      if (wrap.dataset.chain === chain.key) return;
      wrap.dataset.chain = chain.key;
      wrap.textContent = "";
      const img = document.createElement("img");
      img.alt = "";
      img.src = chain.logo;
      img.addEventListener("error", () => { wrap.textContent = ""; });
      wrap.appendChild(img);
    });
  }

  /* ---------- imported tokens (by contract address) ---------- */
  const importedCache = {};

  function importKey(chain) {
    return "the-agent-swap-imported-" + chain.key;
  }

  function loadImported(chain) {
    if (importedCache[chain.key]) return importedCache[chain.key];
    let list = [];
    try {
      const raw = JSON.parse(localStorage.getItem(importKey(chain)) || "[]");
      if (Array.isArray(raw)) {
        list = raw
          .filter((x) => x && typeof x.address === "string" && window.ethers && window.ethers.isAddress(x.address))
          .map((x) => {
            const address = window.ethers.getAddress(x.address);
            return {
              id: "imp:" + address.toLowerCase(),
              symbol: String(x.symbol || "TOKEN").slice(0, 16),
              name: String(x.name || x.symbol || "Imported token").slice(0, 48),
              address,
              decimals: Number.isInteger(x.decimals) ? x.decimals : 18,
              imported: true,
            };
          });
      }
    } catch (_) {
      list = [];
    }
    importedCache[chain.key] = list;
    return list;
  }

  function saveImported(chain, list) {
    importedCache[chain.key] = list;
    try {
      localStorage.setItem(
        importKey(chain),
        JSON.stringify(list.map((x) => ({ address: x.address, symbol: x.symbol, name: x.name, decimals: x.decimals })))
      );
    } catch (_) {}
  }

  function tokenList(chain) {
    const base = [...chain.tokens, projectToken(chain)];
    const proj = projectContract().toLowerCase();
    const known = new Set(base.filter((x) => x.address).map((x) => x.address.toLowerCase()));
    loadImported(chain).forEach((tok) => {
      const a = tok.address.toLowerCase();
      if (known.has(a) || (proj && a === proj)) return;
      base.push(tok);
    });
    return base;
  }

  function routeAddress(token, chain) {
    if (token.isNative) return chain.wrapped;
    return token.address;
  }

  function buildPaths(tokenIn, tokenOut, chain) {
    const a = routeAddress(tokenIn, chain);
    const b = routeAddress(tokenOut, chain);
    if (!a || !b || a.toLowerCase() === b.toLowerCase()) return [];
    const paths = [[a, b]];
    const w = chain.wrapped;
    if (a.toLowerCase() !== w.toLowerCase() && b.toLowerCase() !== w.toLowerCase()) {
      paths.push([a, w, b]);
    }
    return paths;
  }

  const state = {
    account: null,
    chainId: null,
    tokenInId: "native",
    tokenOutId: "project",
    amountIn: "",
    amountOut: "",
    quote: null,
    slippageBps: 100,
    quoting: false,
    busy: false,
    needsApprove: false,
    status: "",
    txHash: "",
    openPicker: null,
    balances: {},
    pickerQuery: "",
    lookup: null,
  };

  let readProvider = null;
  let quoteTimer = null;

  function ethersOk() {
    return Boolean(window.ethers && window.ethers.BrowserProvider);
  }

  function getInjected() {
    const eth = window.ethereum;
    if (!eth) return null;
    if (Array.isArray(eth.providers) && eth.providers.length) {
      return eth.providers.find((p) => p.isMetaMask) || eth.providers[0];
    }
    return eth;
  }

  async function ensureReadProvider(chain) {
    if (readProvider && readProvider._agentChain === chain.key) return readProvider;
    const { JsonRpcProvider } = window.ethers;
    let lastErr = null;
    for (const url of chain.rpc) {
      try {
        const provider = new JsonRpcProvider(url, chain.id, { staticNetwork: true });
        await provider.getBlockNumber();
        provider._agentChain = chain.key;
        readProvider = provider;
        return readProvider;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("No RPC");
  }

  function shortAddr(a) {
    if (!a) return "";
    return a.slice(0, 6) + "…" + a.slice(-4);
  }

  function fmtAmount(value, decimals, maxFrac) {
    try {
      const s = window.ethers.formatUnits(value, decimals);
      const [i, f = ""] = s.split(".");
      const frac = f.slice(0, maxFrac != null ? maxFrac : 6).replace(/0+$/, "");
      return frac ? i + "." + frac : i;
    } catch (_) {
      return "0";
    }
  }

  function parseAmount(str, decimals) {
    const clean = String(str || "").trim();
    if (!clean || !/^\d*\.?\d+$/.test(clean)) return null;
    try {
      return window.ethers.parseUnits(clean, decimals);
    } catch (_) {
      return null;
    }
  }

  function el(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    const node = el(id);
    if (node) node.textContent = text;
  }

  function findToken(chain, id) {
    return tokenList(chain).find((tok) => tok.id === id) || null;
  }

  async function fetchBalance(chain, token, account) {
    if (!account) return 0n;
    const provider = await ensureReadProvider(chain);
    if (token.isNative) return provider.getBalance(account);
    if (!token.address) return 0n;
    const c = new window.ethers.Contract(token.address, ERC20_ABI, provider);
    return c.balanceOf(account);
  }

  async function refreshBalances() {
    const chain = resolveChain();
    const account = state.account;
    const tin = findToken(chain, state.tokenInId);
    const tout = findToken(chain, state.tokenOutId);
    if (!tin || !tout) return;
    try {
      const [bin, bout] = await Promise.all([
        fetchBalance(chain, tin, account),
        fetchBalance(chain, tout, account),
      ]);
      state.balances.in = bin;
      state.balances.out = bout;
      setText("swap-bal-in", account ? t("swap_balance", "Balance") + " " + fmtAmount(bin, tin.decimals) : t("swap_balance", "Balance") + " —");
      setText("swap-bal-out", account ? t("swap_balance", "Balance") + " " + fmtAmount(bout, tout.decimals) : t("swap_balance", "Balance") + " —");
    } catch (_) {
      setText("swap-bal-in", t("swap_balance", "Balance") + " —");
      setText("swap-bal-out", t("swap_balance", "Balance") + " —");
    }
  }

  async function bestQuote(chain, tokenIn, tokenOut, amountIn) {
    const provider = await ensureReadProvider(chain);
    const router = new window.ethers.Contract(chain.router, ROUTER_ABI, provider);
    const paths = buildPaths(tokenIn, tokenOut, chain);
    let best = null;
    for (const path of paths) {
      try {
        const amounts = await router.getAmountsOut(amountIn, path);
        const out = amounts[amounts.length - 1];
        if (!best || out > best.amountOut) {
          best = { path, amounts, amountOut: out, amountIn };
        }
      } catch (_) {
        /* no liquidity on this path */
      }
    }
    return best;
  }

  function priceImpactBps(quote) {
    if (!quote || quote.amounts.length < 2) return null;
    /* rough mid from first hop only when 2-hop; keep simple: compare input/output via path length */
    return null;
  }

  function impactFromQuote(tokenIn, tokenOut, quote) {
    if (!quote || quote.amounts.length < 2) return null;
    try {
      const inAmt = Number(window.ethers.formatUnits(quote.amountIn, tokenIn.decimals));
      const outAmt = Number(window.ethers.formatUnits(quote.amountOut, tokenOut.decimals));
      if (!(inAmt > 0) || !(outAmt > 0)) return null;
      /* Without a true mid price we show execution rate only; impact stays N/A unless same-stable heuristic */
      const stable = (s) => ["USDT", "USDC", "BUSD", "DAI"].includes(String(s).toUpperCase());
      if (stable(tokenIn.symbol) && stable(tokenOut.symbol)) {
        const ideal = inAmt;
        const impact = ((ideal - outAmt) / ideal) * 100;
        return Math.max(0, impact);
      }
      if (tokenIn.isNative && stable(tokenOut.symbol)) return null;
      return null;
    } catch (_) {
      return null;
    }
  }

  async function runQuote() {
    const chain = resolveChain();
    const tin = findToken(chain, state.tokenInId);
    const tout = findToken(chain, state.tokenOutId);
    const outInput = el("swap-amount-out");
    const details = el("swap-details");
    if (!tin || !tout) return;

    if (projectTradePaused(tin, tout)) {
      state.quote = null;
      state.amountOut = "";
      if (outInput) outInput.value = "";
      setText("swap-status", closedMessage());
      state.status = closedMessage();
      renderAction();
      if (details) details.hidden = true;
      return;
    }

    if (tin.isProject && tin.pending) {
      state.quote = null;
      state.amountOut = "";
      if (outInput) outInput.value = "";
      setText("swap-status", t("swap_contract_pending", "Token contract not set yet."));
      renderAction();
      if (details) details.hidden = true;
      return;
    }
    if (tout.isProject && tout.pending) {
      state.quote = null;
      state.amountOut = "";
      if (outInput) outInput.value = "";
      setText("swap-status", t("swap_contract_pending", "Token contract not set yet."));
      renderAction();
      if (details) details.hidden = true;
      return;
    }
    if (tin.id === tout.id || routeAddress(tin, chain) === routeAddress(tout, chain)) {
      state.quote = null;
      state.amountOut = "";
      if (outInput) outInput.value = "";
      setText("swap-status", t("swap_same_token", "Choose two different tokens."));
      renderAction();
      if (details) details.hidden = true;
      return;
    }

    const amountIn = parseAmount(state.amountIn, tin.decimals);
    if (!amountIn || amountIn <= 0n) {
      state.quote = null;
      state.amountOut = "";
      if (outInput) outInput.value = "";
      if (details) details.hidden = true;
      if (!state.status || state.status === closedMessage() || state.status === t("swap_no_route", "No route for this pair.") || state.status === t("swap_contract_pending", "Token contract not set yet.")) {
        setText("swap-status", "");
        state.status = "";
      }
      renderAction();
      return;
    }

    state.quoting = true;
    state.needsApprove = false;
    renderAction();
    try {
      const quote = await bestQuote(chain, tin, tout, amountIn);
      if (!quote) {
        state.quote = null;
        state.amountOut = "";
        if (outInput) outInput.value = "";
        setText("swap-status", t("swap_no_route", "No route for this pair."));
        if (details) details.hidden = true;
      } else {
        state.quote = quote;
        state.amountOut = fmtAmount(quote.amountOut, tout.decimals, 8);
        try {
          state.needsApprove = state.account && state.chainId === chain.id
            ? await needsApprove(chain, tin, quote.amountIn)
            : false;
        } catch (_) {
          state.needsApprove = false;
        }
        if (outInput) outInput.value = state.amountOut;
        const minOut = (quote.amountOut * BigInt(10000 - state.slippageBps)) / 10000n;
        try {
          const inNum = Number(window.ethers.formatUnits(quote.amountIn, tin.decimals));
          const outNum = Number(window.ethers.formatUnits(quote.amountOut, tout.decimals));
          const rate = inNum > 0 ? outNum / inNum : 0;
          const rateText = rate >= 1000 ? rate.toFixed(2) : rate >= 1 ? rate.toFixed(6) : rate.toPrecision(6);
          setText("swap-rate", "1 " + tin.symbol + " ≈ " + rateText + " " + tout.symbol);
        } catch (_) {
          setText("swap-rate", "—");
        }
        setText("swap-min", fmtAmount(minOut, tout.decimals, 8) + " " + tout.symbol);
        setText("swap-slip", (state.slippageBps / 100).toFixed(2) + "%");
        const impact = impactFromQuote(tin, tout, quote);
        setText("swap-impact", impact == null ? "—" : impact.toFixed(2) + "%");
        setText("swap-route", quote.path.map(shortAddr).join(" → "));
        if (details) details.hidden = false;
        if (state.status === closedMessage() || state.status === t("swap_no_route", "No route for this pair.") || state.status === t("swap_contract_pending", "Token contract not set yet.") || state.status === t("swap_same_token", "Choose two different tokens.")) {
          setText("swap-status", "");
          state.status = "";
        }
      }
    } catch (err) {
      state.quote = null;
      setText("swap-status", t("swap_quote_failed", "Quote failed. Try again."));
      if (details) details.hidden = true;
      console.warn("[swap] quote", err);
    } finally {
      state.quoting = false;
      renderAction();
    }
  }

  function scheduleQuote() {
    clearTimeout(quoteTimer);
    quoteTimer = setTimeout(runQuote, 280);
  }

  function renderTokenButtons() {
    const chain = resolveChain();
    const tin = findToken(chain, state.tokenInId);
    const tout = findToken(chain, state.tokenOutId);
    const inBtn = el("swap-token-in");
    const outBtn = el("swap-token-out");
    if (inBtn && tin) {
      paintLogo(inBtn.querySelector("[data-logo]"), tin, chain);
      inBtn.querySelector("[data-sym]").textContent = tin.symbol;
      inBtn.title = tin.pending ? t("swap_contract_pending", "Token contract not set yet.") : tin.name;
    }
    if (outBtn && tout) {
      paintLogo(outBtn.querySelector("[data-logo]"), tout, chain);
      outBtn.querySelector("[data-sym]").textContent = tout.symbol;
      outBtn.title = tout.pending ? t("swap_contract_pending", "Token contract not set yet.") : tout.name;
    }
  }

  function renderNetwork() {
    const chain = resolveChain();
    setText("swap-network", chain.short);
    const note = el("swap-network-note");
    if (note) {
      const configured = String(cfg().chain || "").trim();
      const name = note.querySelector("[data-chain-name]");
      if (name) name.textContent = configured ? chain.label : chain.short;
      else note.textContent = configured ? chain.label : chain.short;
      note.title = chain.label;
    }
    paintChainLogos(chain);
  }

  function renderAction() {
    const btn = el("swap-action");
    if (!btn) return;
    const chain = resolveChain();
    const tin = findToken(chain, state.tokenInId);
    const tout = findToken(chain, state.tokenOutId);
    const pendingProject = (tin && tin.isProject && tin.pending) || (tout && tout.isProject && tout.pending);
    btn.disabled = false;
    btn.classList.remove("is-warn");

    if (!getInjected()) {
      btn.textContent = t("swap_install_wallet", "Install a wallet");
      btn.dataset.mode = "install";
      return;
    }
    if (!state.account) {
      btn.textContent = t("swap_connect", "Connect wallet");
      btn.dataset.mode = "connect";
      return;
    }
    if (state.chainId !== chain.id) {
      btn.textContent = t("swap_switch_network", "Switch network") + " · " + chain.short;
      btn.dataset.mode = "switch";
      return;
    }
    if (projectTradePaused(tin, tout)) {
      btn.textContent = t("swap_opens_jan", "Trading opens January 7, 2027, 9:00 AM ET");
      btn.dataset.mode = "closed";
      btn.disabled = true;
      return;
    }
    if (pendingProject) {
      btn.textContent = t("swap_waiting_contract", "Waiting for contract");
      btn.dataset.mode = "pending";
      btn.disabled = true;
      btn.classList.add("is-warn");
      return;
    }
    if (state.busy) {
      btn.textContent = t("swap_confirm_wallet", "Confirm in wallet…");
      btn.dataset.mode = "busy";
      btn.disabled = true;
      return;
    }
    if (state.quoting) {
      btn.textContent = t("swap_quoting", "Fetching quote…");
      btn.dataset.mode = "quoting";
      btn.disabled = true;
      return;
    }
    if (!state.quote) {
      btn.textContent = t("swap_enter_amount", "Enter an amount");
      btn.dataset.mode = "idle";
      btn.disabled = true;
      return;
    }
    if (state.needsApprove) {
      btn.textContent = t("swap_approve", "Approve");
      btn.dataset.mode = "approve";
      return;
    }
    btn.textContent = t("swap_swap", "Swap");
    btn.dataset.mode = "swap";
  }

  async function needsApprove(chain, tokenIn, amountIn) {
    if (tokenIn.isNative || !tokenIn.address || !state.account) return false;
    const provider = await ensureReadProvider(chain);
    const c = new window.ethers.Contract(tokenIn.address, ERC20_ABI, provider);
    const allowance = await c.allowance(state.account, chain.router);
    return allowance < amountIn;
  }

  async function connectWallet() {
    const injected = getInjected();
    if (!injected) {
      setText("swap-status", t("swap_no_wallet", "No injected wallet found."));
      return;
    }
    try {
      const accounts = await injected.request({ method: "eth_requestAccounts" });
      state.account = accounts[0] || null;
      const cid = await injected.request({ method: "eth_chainId" });
      state.chainId = Number.parseInt(cid, 16);
      setText("swap-account", state.account ? shortAddr(state.account) : "");
      const wrap = el("swap-account-wrap");
      if (wrap) wrap.hidden = !state.account;
      await refreshBalances();
      scheduleQuote();
      renderAction();
    } catch (err) {
      setText("swap-status", t("swap_connect_rejected", "Wallet connection rejected."));
      console.warn("[swap] connect", err);
    }
  }

  async function switchNetwork() {
    const chain = resolveChain();
    const injected = getInjected();
    if (!injected) return;
    try {
      await injected.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: chain.hex }],
      });
    } catch (err) {
      if (err && (err.code === 4902 || err.code === -32603)) {
        try {
          await injected.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: chain.hex,
                chainName: chain.label,
                nativeCurrency: { name: chain.nativeSymbol, symbol: chain.nativeSymbol, decimals: 18 },
                rpcUrls: chain.rpc,
                blockExplorerUrls: [chain.explorer],
              },
            ],
          });
        } catch (addErr) {
          setText("swap-status", t("swap_switch_failed", "Could not switch network."));
          console.warn("[swap] add chain", addErr);
        }
      } else {
        setText("swap-status", t("swap_switch_failed", "Could not switch network."));
        console.warn("[swap] switch", err);
      }
    }
  }

  async function doApproveOnly() {
    const chain = resolveChain();
    const tin = findToken(chain, state.tokenInId);
    if (projectTradePaused(tin, findToken(chain, state.tokenOutId))) return;
    if (!tin || !state.quote) return;
    state.busy = true;
    renderAction();
    try {
      await doApprove(chain, tin);
      state.needsApprove = false;
      renderAction();
    } catch (err) {
      const msg = String(err && (err.shortMessage || err.reason || err.message) || "");
      if (/user rejected|denied|ACTION_REJECTED/i.test(msg)) {
        setText("swap-status", t("swap_rejected", "Transaction rejected."));
      } else {
        setText("swap-status", t("swap_failed", "Swap failed."));
      }
      console.warn("[swap] approve", err);
    } finally {
      state.busy = false;
      renderAction();
    }
  }

  async function doApprove(chain, tokenIn) {
    const injected = getInjected();
    const browser = new window.ethers.BrowserProvider(injected, "any");
    const signer = await browser.getSigner();
    const c = new window.ethers.Contract(tokenIn.address, ERC20_ABI, signer);
    const tx = await c.approve(chain.router, window.ethers.MaxUint256);
    setText("swap-status", t("swap_approving", "Approval submitted…"));
    const rec = await tx.wait();
    state.txHash = rec.hash;
    setText("swap-status", t("swap_approved", "Approved."));
    updateTxLink(chain, rec.hash);
  }

  async function doSwap() {
    const chain = resolveChain();
    const tin = findToken(chain, state.tokenInId);
    const tout = findToken(chain, state.tokenOutId);
    if (!tin || !tout || !state.quote || !state.account) return;
    if ((tin.isProject && tin.pending) || (tout.isProject && tout.pending)) return;
    if (projectTradePaused(tin, tout)) return;

    const amountIn = state.quote.amountIn;
    const minOut = (state.quote.amountOut * BigInt(10000 - state.slippageBps)) / 10000n;
    const path = state.quote.path;
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 20);
    const injected = getInjected();

    state.busy = true;
    renderAction();
    try {
      if (state.chainId !== chain.id) {
        await switchNetwork();
        const cid = await injected.request({ method: "eth_chainId" });
        state.chainId = Number.parseInt(cid, 16);
        if (state.chainId !== chain.id) throw new Error("wrong network");
      }

      if (await needsApprove(chain, tin, amountIn)) {
        setText("swap-status", t("swap_need_approve", "Approval required…"));
        await doApprove(chain, tin);
      }

      const browser = new window.ethers.BrowserProvider(injected, "any");
      const signer = await browser.getSigner();
      const router = new window.ethers.Contract(chain.router, ROUTER_ABI, signer);
      let tx;
      setText("swap-status", t("swap_confirm_wallet", "Confirm in wallet…"));
      if (tin.isNative) {
        tx = await router.swapExactETHForTokens(minOut, path, state.account, deadline, { value: amountIn });
      } else if (tout.isNative) {
        tx = await router.swapExactTokensForETH(amountIn, minOut, path, state.account, deadline);
      } else {
        tx = await router.swapExactTokensForTokens(amountIn, minOut, path, state.account, deadline);
      }
      setText("swap-status", t("swap_submitted", "Transaction submitted…"));
      updateTxLink(chain, tx.hash);
      const rec = await tx.wait();
      state.txHash = rec.hash;
      setText("swap-status", t("swap_success", "Swap confirmed."));
      updateTxLink(chain, rec.hash);
      await refreshBalances();
      scheduleQuote();
    } catch (err) {
      const msg = String(err && (err.shortMessage || err.reason || err.message) || "");
      if (/user rejected|denied|ACTION_REJECTED/i.test(msg)) {
        setText("swap-status", t("swap_rejected", "Transaction rejected."));
      } else {
        setText("swap-status", t("swap_failed", "Swap failed."));
      }
      console.warn("[swap] swap", err);
    } finally {
      state.busy = false;
      renderAction();
    }
  }

  function updateTxLink(chain, hash) {
    const link = el("swap-tx");
    if (!link || !hash) return;
    link.hidden = false;
    link.href = chain.explorer + "/tx/" + hash;
    link.textContent = t("swap_view_tx", "View on explorer");
  }

  function closePicker() {
    state.openPicker = null;
    state.lookup = null;
    const pop = el("swap-picker");
    if (pop) pop.hidden = true;
  }

  function selectToken(side, tok) {
    const other = side === "in" ? state.tokenOutId : state.tokenInId;
    if (tok.id === other) {
      /* Picking the token already on the other side flips the pair, like common swap UIs. */
      if (side === "in") {
        state.tokenOutId = state.tokenInId;
        state.tokenInId = tok.id;
      } else {
        state.tokenInId = state.tokenOutId;
        state.tokenOutId = tok.id;
      }
    } else if (side === "in") state.tokenInId = tok.id;
    else state.tokenOutId = tok.id;
    closePicker();
    renderTokenButtons();
    refreshBalances();
    scheduleQuote();
    renderAction();
  }

  function matchesQuery(tok, q) {
    if (!q) return true;
    const hay = [tok.symbol, tok.name, tok.address || ""].join(" ").toLowerCase();
    return hay.includes(q);
  }

  function fmtBal(v, tok) {
    return fmtAmount(v, tok.decimals, 4);
  }

  async function fillRowBalances(chain, rows) {
    if (!state.account) return;
    await Promise.all(
      rows.map(async ({ tok, node }) => {
        if (tok.pending) return;
        try {
          const bal = await fetchBalance(chain, tok, state.account);
          if (node.isConnected) node.textContent = fmtBal(bal, tok);
        } catch (_) {}
      })
    );
  }

  function renderPicker() {
    const chain = resolveChain();
    const side = state.openPicker;
    const list = el("swap-picker-list");
    if (!side || !list) return;
    const q = String(state.pickerQuery || "").trim().toLowerCase();
    const currentId = side === "in" ? state.tokenInId : state.tokenOutId;
    const otherId = side === "in" ? state.tokenOutId : state.tokenInId;
    const all = tokenList(chain);

    /* popular chips */
    const popWrap = el("swap-popular-wrap");
    const popRow = el("swap-popular");
    if (popRow) {
      popRow.textContent = "";
      const popular = all.filter((tok) => tok.popular || tok.isProject);
      popular.forEach((tok) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "swap-chip" + (tok.id === currentId ? " is-active" : "");
        chip.dataset.tokenId = tok.id;
        const logo = document.createElement("span");
        logo.className = "tok-logo";
        paintLogo(logo, tok, chain);
        const sym = document.createElement("span");
        sym.textContent = tok.symbol;
        chip.append(logo, sym);
        chip.title = tok.pending ? t("swap_contract_pending", "Token contract not set yet.") : tok.name;
        chip.addEventListener("click", () => selectToken(side, tok));
        popRow.appendChild(chip);
      });
      if (popWrap) popWrap.hidden = Boolean(q) || !popular.length;
    }

    /* list */
    list.textContent = "";
    const shown = all.filter((tok) => matchesQuery(tok, q));
    const rows = [];
    shown.forEach((tok) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swap-sheet-item" + (tok.id === currentId ? " is-selected" : "");
      btn.dataset.tokenId = tok.id;
      if (tok.id === currentId) btn.setAttribute("aria-current", "true");

      const logo = document.createElement("span");
      logo.className = "tok-logo";
      paintLogo(logo, tok, chain);

      const text = document.createElement("span");
      text.className = "swap-sheet-text";
      const sym = document.createElement("span");
      sym.className = "swap-sheet-sym";
      sym.textContent = tok.symbol;
      if (tok.imported) {
        const tag = document.createElement("span");
        tag.className = "swap-tag";
        tag.textContent = t("swap_imported", "Imported");
        sym.appendChild(tag);
      }
      const name = document.createElement("span");
      name.className = "swap-sheet-name";
      name.textContent =
        (tok.pending ? t("swap_contract_pending", "Token contract not set yet.") : tok.name) +
        (tok.address ? " · " + shortAddr(tok.address) : "");
      text.append(sym, name);

      const sideCol = document.createElement("span");
      sideCol.className = "swap-sheet-side";
      const bal = document.createElement("span");
      bal.className = "swap-sheet-bal";
      if (state.account && !tok.pending) {
        bal.textContent = "…";
        rows.push({ tok, node: bal });
      }
      sideCol.appendChild(bal);
      if (tok.id === otherId) {
        const o = document.createElement("span");
        o.textContent = side === "in" ? t("swap_you_receive", "You receive") : t("swap_you_pay", "You pay");
        sideCol.appendChild(o);
      }

      btn.append(logo, text, sideCol);
      btn.addEventListener("click", () => {
        if (tok.id === currentId) closePicker();
        else selectToken(side, tok);
      });
      list.appendChild(btn);
    });
    fillRowBalances(chain, rows);

    renderImport(chain, q, shown);

    const empty = el("swap-picker-empty");
    if (empty) {
      const importBox = el("swap-import");
      const importVisible = importBox && !importBox.hidden;
      empty.hidden = shown.length > 0 || importVisible || !q;
      empty.textContent = t("swap_no_results", "No tokens found.");
    }
  }

  let lookupSeq = 0;

  function isAddressQuery(q) {
    return /^0x[0-9a-fA-F]{40}$/.test(q);
  }

  function renderImport(chain, q, shown) {
    const box = el("swap-import");
    if (!box) return;
    const raw = String(state.pickerQuery || "").trim();
    if (!isAddressQuery(raw)) {
      box.hidden = true;
      box.textContent = "";
      state.lookup = null;
      return;
    }
    const addr = window.ethers.getAddress(raw);
    const existing = tokenList(chain).find((tok) => tok.address && tok.address.toLowerCase() === addr.toLowerCase());
    if (existing) {
      box.hidden = true;
      box.textContent = "";
      return;
    }
    box.hidden = false;
    const cached = state.lookup && state.lookup.address === addr && state.lookup.chain === chain.key ? state.lookup : null;
    if (cached && cached.status !== "loading") {
      paintImport(chain, cached);
      return;
    }
    if (cached && cached.status === "loading") return;
    state.lookup = { address: addr, chain: chain.key, status: "loading" };
    box.textContent = "";
    const st = document.createElement("p");
    st.className = "swap-import-status";
    st.textContent = t("swap_looking_up", "Looking up token…");
    box.appendChild(st);
    lookupToken(chain, addr);
  }

  async function lookupToken(chain, addr) {
    const seq = ++lookupSeq;
    let result;
    try {
      const provider = await ensureReadProvider(chain);
      const code = await provider.getCode(addr);
      if (!code || code === "0x") throw new Error("not a contract");
      const c = new window.ethers.Contract(addr, ERC20_ABI, provider);
      const [decimals, symbol, name] = await Promise.all([
        c.decimals(),
        c.symbol().catch(() => "TOKEN"),
        c.name().catch(() => ""),
      ]);
      result = {
        address: addr,
        chain: chain.key,
        status: "found",
        decimals: Number(decimals),
        symbol: String(symbol || "TOKEN").slice(0, 16),
        name: String(name || symbol || "Imported token").slice(0, 48),
      };
    } catch (err) {
      result = { address: addr, chain: chain.key, status: "missing" };
      console.warn("[swap] lookup", err);
    }
    if (seq !== lookupSeq || !state.openPicker) return;
    if (String(state.pickerQuery || "").trim().toLowerCase() !== addr.toLowerCase()) return;
    state.lookup = result;
    paintImport(chain, result);
    const empty = el("swap-picker-empty");
    if (empty) empty.hidden = true;
  }

  function paintImport(chain, info) {
    const box = el("swap-import");
    const side = state.openPicker;
    if (!box || !side) return;
    box.textContent = "";
    box.hidden = false;
    if (info.status !== "found") {
      const st = document.createElement("p");
      st.className = "swap-import-status";
      st.textContent = t("swap_not_token", "No token found at this address.");
      box.appendChild(st);
      return;
    }
    const tok = {
      id: "imp:" + info.address.toLowerCase(),
      symbol: info.symbol,
      name: info.name,
      address: info.address,
      decimals: info.decimals,
      imported: true,
    };
    const card = document.createElement("div");
    card.className = "swap-import-card";
    const logo = document.createElement("span");
    logo.className = "tok-logo";
    paintLogo(logo, tok, chain);
    const text = document.createElement("span");
    text.className = "swap-sheet-text";
    const sym = document.createElement("span");
    sym.className = "swap-sheet-sym";
    sym.textContent = tok.symbol;
    const name = document.createElement("span");
    name.className = "swap-sheet-name";
    name.textContent = tok.name + " · " + shortAddr(tok.address);
    text.append(sym, name);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-line";
    btn.id = "swap-import-btn";
    btn.textContent = t("swap_import", "Import");
    btn.addEventListener("click", () => {
      const list = loadImported(chain).filter((x) => x.address.toLowerCase() !== tok.address.toLowerCase());
      list.push(tok);
      saveImported(chain, list);
      selectToken(side, tok);
    });
    card.append(logo, text, btn);
    const note = document.createElement("p");
    note.className = "swap-import-note";
    note.textContent = t("swap_import_warning", "Imported by contract address. Check the address before trading.");
    box.append(card, note);
  }

  function openPicker(side) {
    const pop = el("swap-picker");
    const list = el("swap-picker-list");
    if (!pop || !list) return;
    state.openPicker = side;
    state.pickerQuery = "";
    state.lookup = null;
    const search = el("swap-picker-search");
    if (search) search.value = "";
    applyPickerLabels();
    renderPicker();
    pop.hidden = false;
    if (search && window.matchMedia && window.matchMedia("(min-width: 720px)").matches) {
      setTimeout(() => search.focus({ preventScroll: true }), 30);
    }
  }

  function applyPickerLabels() {
    const chain = resolveChain();
    setText("swap-picker-title", t("swap_select_token", "Select token"));
    setText("swap-picker-net-label", t("swap_network", "Network"));
    setText("swap-popular-label", t("swap_popular", "Popular tokens"));
    setText("swap-list-label", t("swap_token_list", "Token list"));
    const chip = el("swap-picker-net");
    if (chip) {
      const n = chip.querySelector("[data-chain-name]");
      if (n) n.textContent = chain.networkName || chain.label;
    }
    const search = el("swap-picker-search");
    if (search) {
      const ph = t("swap_search_placeholder", "Search name or paste address");
      search.placeholder = ph;
      search.setAttribute("aria-label", ph);
    }
    paintChainLogos(chain);
  }

  function wire() {
    const root = el("swap-root");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";

    el("swap-connect")?.addEventListener("click", connectWallet);
    el("swap-action")?.addEventListener("click", async () => {
      const mode = el("swap-action")?.dataset.mode;
      if (mode === "install") {
        window.open("https://metamask.io/download/", "_blank", "noopener");
        return;
      }
      if (mode === "connect") return connectWallet();
      if (mode === "switch") return switchNetwork();
      if (mode === "approve") return doApproveOnly();
      if (mode === "swap") return doSwap();
    });

    el("swap-token-in")?.addEventListener("click", () => openPicker("in"));
    el("swap-token-out")?.addEventListener("click", () => openPicker("out"));
    el("swap-picker-close")?.addEventListener("click", closePicker);
    el("swap-picker")?.addEventListener("click", (e) => {
      if (e.target === el("swap-picker")) closePicker();
    });
    el("swap-picker-search")?.addEventListener("input", (e) => {
      state.pickerQuery = e.target.value;
      if (state.openPicker) renderPicker();
    });
    el("swap-picker-search")?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const first = document.querySelector('#swap-picker-list .swap-sheet-item:not([aria-current="true"])') || el("swap-import-btn");
      if (first && state.pickerQuery.trim()) first.click();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.openPicker) closePicker();
    });

    el("swap-flip")?.addEventListener("click", () => {
      const a = state.tokenInId;
      state.tokenInId = state.tokenOutId;
      state.tokenOutId = a;
      const amountOut = state.amountOut;
      /* keep typed in amount; clear derived out until requote */
      renderTokenButtons();
      refreshBalances();
      scheduleQuote();
      renderAction();
    });

    el("swap-amount-in")?.addEventListener("input", (e) => {
      state.amountIn = e.target.value;
      scheduleQuote();
      renderAction();
    });

    el("swap-max")?.addEventListener("click", async () => {
      const chain = resolveChain();
      const tin = findToken(chain, state.tokenInId);
      if (!tin || !state.account) return;
      await refreshBalances();
      let bal = state.balances.in || 0n;
      if (tin.isNative && bal > window.ethers.parseEther("0.002")) {
        bal -= window.ethers.parseEther("0.002");
      }
      state.amountIn = fmtAmount(bal, tin.decimals, 8);
      const input = el("swap-amount-in");
      if (input) input.value = state.amountIn;
      scheduleQuote();
      renderAction();
    });

    el("swap-slip-edit")?.addEventListener("click", () => {
      const cur = (state.slippageBps / 100).toString();
      const next = window.prompt(t("swap_slippage_prompt", "Slippage tolerance (%)"), cur);
      if (next == null) return;
      const n = Number(next);
      if (!Number.isFinite(n) || n < 0.01 || n > 50) {
        setText("swap-status", t("swap_slippage_invalid", "Slippage must be between 0.01 and 50."));
        return;
      }
      state.slippageBps = Math.round(n * 100);
      setText("swap-slip", (state.slippageBps / 100).toFixed(2) + "%");
      scheduleQuote();
    });

    const injected = getInjected();
    if (injected) {
      injected.request({ method: "eth_accounts" }).then((accounts) => {
        if (accounts && accounts[0]) {
          state.account = accounts[0];
          setText("swap-account", shortAddr(state.account));
          const wrap = el("swap-account-wrap");
          if (wrap) wrap.hidden = false;
          injected.request({ method: "eth_chainId" }).then((cid) => {
            state.chainId = Number.parseInt(cid, 16);
            refreshBalances();
            renderAction();
          });
        }
      }).catch(() => {});
      injected.on?.("accountsChanged", (accounts) => {
        state.account = accounts && accounts[0] ? accounts[0] : null;
        setText("swap-account", state.account ? shortAddr(state.account) : "");
        const wrap = el("swap-account-wrap");
        if (wrap) wrap.hidden = !state.account;
        refreshBalances();
        renderAction();
      });
      injected.on?.("chainChanged", (cid) => {
        state.chainId = Number.parseInt(cid, 16);
        readProvider = null;
        refreshBalances();
        scheduleQuote();
        renderAction();
      });
    }

    applyI18n();
    renderNetwork();
    renderTokenButtons();
    renderAction();
    refreshBalances();
    showClosedNotice();
  }

  function showClosedNotice() {
    const chain = resolveChain();
    const tin = findToken(chain, state.tokenInId);
    const tout = findToken(chain, state.tokenOutId);
    if (projectTradePaused(tin, tout)) {
      setText("swap-status", closedMessage());
      state.status = closedMessage();
    }
  }

  function applyI18n() {
    setText("swap-title", t("swap_title", "Swap desk"));
    setText("swap-sub", t("swap_sub", "On-chain trade through your wallet. The project token appears here when its contract is published on this page."));
    setText("swap-label-in", t("swap_you_pay", "You pay"));
    setText("swap-label-out", t("swap_you_receive", "You receive"));
    setText("swap-max", t("swap_max", "Max"));
    setText("swap-detail-rate", t("swap_rate", "Rate"));
    setText("swap-detail-impact", t("swap_impact", "Price impact"));
    setText("swap-detail-min", t("swap_minimum", "Minimum received"));
    setText("swap-detail-slip", t("swap_slippage", "Slippage"));
    setText("swap-detail-route", t("swap_route", "Route"));
    setText("swap-picker-title", t("swap_select_token", "Select token"));
    applyPickerLabels();
    if (state.openPicker) renderPicker();
    const connect = el("swap-connect");
    if (connect && !state.account) connect.textContent = t("swap_connect", "Connect wallet");
    renderNetwork();
    renderTokenButtons();
    renderAction();
    refreshBalances();
    if (state.quote) scheduleQuote();
    showClosedNotice();
  }

  window.addEventListener("site:lang", () => applyI18n());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
})();
