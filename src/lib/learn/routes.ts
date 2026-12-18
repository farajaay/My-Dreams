/** Kit data names routes from its own blueprint; map them onto this app's real pages (no dead links). */
const MAP: Record<string, string> = {
  "/": "/",
  "/dreams": "/dreams",
  "/dreams/affordability": "/dreams/afford",
  "/dreams/car": "/dreams/car",
  "/dreams/gold": "/dreams/gold",
  "/dreams/photography": "/dreams/photo",
  "/learn/academy": "/learn/academy",
  "/learn/products": "/portfolio/products",
  "/learn/guides/banking": "/learn/guides#banking",
  "/learn/guides/platforms": "/learn/guides#platforms",
  "/learn/guides/execution": "/learn/guides#execution",
  "/portfolio/ledger": "/portfolio/ledger",
  "/portfolio/buy-planner": "/portfolio/dca",
  "/portfolio/performance": "/portfolio/holdings",
  "/portfolio/withdraw-planner": "/portfolio/liquidity",
  "/settings/profile": "/lab/profile",
  "/lab/allocation": "/lab/allocation",
  "/lab/income-fi": "/lab/income",
  "/lab/stress-test": "/lab/stress",
  "/lab/personality": "/lab/profile",
  "/lab/engine": "/lab",
};

export function appRoute(kitRoute: string): string {
  return MAP[kitRoute] ?? "/";
}

export const KNOWN_KIT_ROUTES = Object.keys(MAP);
