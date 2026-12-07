// Plan definitions. Prices are examples - change them to your own pricing.
export const BILLING_PLAN_NAMES = {
  BASIC: "FitSize Basic",
  PRO: "FitSize Pro",
  BASIC_ANNUAL: "FitSize Basic (Annual)",
  PRO_ANNUAL: "FitSize Pro (Annual)",
};

const TIER_RANK = { FREE: 0, BASIC: 1, PRO: 2 };

export const PLANS = {
  FREE: {
    key: "FREE",
    label: "Free",
    price: 0,
    maxActiveCharts: 1,
    templateTier: "FREE",
    petCharts: false,
    customization: false,
    recommendations: false,
    advancedAnalytics: false,
    features: [
      "1 active size chart",
      "3 free templates",
      "Storefront size guide popup",
      "Basic analytics",
    ],
  },
  BASIC: {
    key: "BASIC",
    label: "Basic",
    price: 9,
    maxActiveCharts: 10,
    templateTier: "BASIC",
    petCharts: false,
    customization: true,
    recommendations: false,
    advancedAnalytics: false,
    features: [
      "10 active size charts",
      "All 6 standard templates",
      "Colors, fonts and table styles",
      "Basic analytics",
    ],
  },
  PRO: {
    key: "PRO",
    label: "Pro",
    price: 19,
    maxActiveCharts: null, // null = unlimited
    templateTier: "PRO",
    petCharts: true,
    customization: true,
    recommendations: true,
    advancedAnalytics: true,
    features: [
      "Unlimited size charts",
      "All templates + Pet & animal charts",
      "Smart size recommendations",
      "Advanced analytics",
    ],
  },
};

export function canUseTemplate(plan, template) {
  if (!template) return true;
  const planRank = TIER_RANK[plan] ?? 0;
  const reqRank = TIER_RANK[template.tier] ?? 0;
  return planRank >= reqRank;
}

export function canUseCategory(plan, category) {
  if (category === "PETS") return Boolean(PLANS[plan]?.petCharts);
  return true;
}
