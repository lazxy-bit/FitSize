export const BILLING_PLAN_NAMES = {
  BASIC: "FitSize Basic",
  PRO: "FitSize Pro",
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
    price: 49,
    maxActiveCharts: 10,
    templateTier: "BASIC",
    petCharts: false,
    customization: true,
    recommendations: false,
    advancedAnalytics: false,
    features: [
      "10 active size charts",
      "All 6 standard templates",
      "Custom colors, fonts and table styles",
      "Storefront size guide popup",
      "Basic analytics",
    ],
  },
  PRO: {
    key: "PRO",
    label: "Pro",
    price: 99,
    maxActiveCharts: null, // null = unlimited
    templateTier: "PRO",
    petCharts: true,
    customization: true,
    recommendations: true,
    advancedAnalytics: true,
    features: [
      "Unlimited active size charts",
      "All templates + Pet & animal charts",
      "Customization features",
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
