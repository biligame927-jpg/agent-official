/* Fill when brand/token details are confirmed.
   Empty name/ticker/symbol must not invent a brand on the page.

   Swap: paste the token contract into SITE.contract.
   SITE.chain accepts "bsc" | "ethereum" (empty → swap defaults to BSC). */
window.SITE = {
  name: "",
  ticker: "",
  symbol: "",
  chain: "",
  supply: "",
  liquidity: "",
  /* Paste the official token contract address here when ready: */
  contract: "",
  buyUrl: "#buy",
  xUrl: "#",
  discordUrl: "#",
  docsUrl: "#",
};
