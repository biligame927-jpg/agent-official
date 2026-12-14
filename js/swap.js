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
      tokens: [
        { id: "native", symbol: "BNB", name: "BNB", address: null, decimals: 18, isNative: true },
        { id: "wbnb", symbol: "WBNB", name: "Wrapped BNB", address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", decimals: 18 },
        { id: "usdt", symbol: "USDT", name: "Tether USD", address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
        { id: "usdc", symbol: "USDC", name: "USD Coin", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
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
      tokens: [
        { id: "native", symbol: "ETH", name: "Ether", address: null, decimals: 18, isNative: true },
        { id: "weth", symbol: "WETH", name: "Wrapped Ether", address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", decimals: 18 },
        { id: "usdt", symbol: "USDT", name: "Tether USD", address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
        { id: "usdc", symbol: "USDC", name: "USD Coin", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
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
    return "The Agent";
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

  function tokenList(chain) {
    return [...chain.tokens, projectToken(chain)];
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
      if (!state.status || state.status === t("swap_no_route", "No route for this pair.") || state.status === t("swap_contract_pending", "Token contract not set yet.")) {
        setText("swap-status", "");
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
        if (state.status === t("swap_no_route", "No route for this pair.") || state.status === t("swap_contract_pending", "Token contract not set yet.") || state.status === t("swap_same_token", "Choose two different tokens.")) {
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
      inBtn.querySelector("[data-sym]").textContent = tin.symbol;
      inBtn.title = tin.pending ? t("swap_contract_pending", "Token contract not set yet.") : tin.name;
    }
    if (outBtn && tout) {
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
      note.textContent = configured ? chain.label : chain.short;
      note.title = chain.label;
    }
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
    const pop = el("swap-picker");
    if (pop) pop.hidden = true;
  }

  function openPicker(side) {
    const chain = resolveChain();
    const pop = el("swap-picker");
    const list = el("swap-picker-list");
    if (!pop || !list) return;
    state.openPicker = side;
    list.innerHTML = "";
    tokenList(chain).forEach((tok) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swap-sheet-item";
      const other = side === "in" ? state.tokenOutId : state.tokenInId;
      if (tok.id === other && !tok.pending) btn.disabled = false;
      btn.innerHTML =
        '<span class="swap-sheet-sym">' +
        tok.symbol +
        '</span><span class="swap-sheet-name">' +
        (tok.pending ? t("swap_contract_pending", "Token contract not set yet.") : tok.name) +
        (tok.address ? " · " + shortAddr(tok.address) : "") +
        "</span>";
      btn.addEventListener("click", () => {
        if (side === "in") state.tokenInId = tok.id;
        else state.tokenOutId = tok.id;
        closePicker();
        renderTokenButtons();
        refreshBalances();
        scheduleQuote();
        renderAction();
      });
      list.appendChild(btn);
    });
    pop.hidden = false;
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
    const connect = el("swap-connect");
    if (connect && !state.account) connect.textContent = t("swap_connect", "Connect wallet");
    renderNetwork();
    renderTokenButtons();
    renderAction();
    refreshBalances();
    if (state.quote) scheduleQuote();
  }

  window.addEventListener("site:lang", () => applyI18n());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
})();
