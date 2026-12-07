// Plan definitions. Prices are examples - change them to your own pricing.
export const BILLING_PLAN_NAMES = {
  BASIC: "FitSize Basic",
  PRO: "FitSize Pro",
  BASIC_ANNUAL: "FitSize Basic (Annual)",
  PRO_ANNUAL: "FitSize Pro (Annual)",
};

export const PLANS = {
  FREE: {
    key: "FREE", label: "Free", price: 0, maxActiveCharts: 1,
    allTemplates: false, customization: false, recommendations: false, advancedAnalytics: false,
    features: ["1 active size chart", "3 free templates", "Storefront size guide popup", "Basic analytics"],
  },
  BASIC: {
    key: "BASIC", label: "Basic", price: 9, maxActiveCharts: 10,
    allTemplates: true, customization: true, recommendations: false, advancedAnalytics: false,
    features: ["10 active size charts", "All 6 templates", "Colors, fonts and table styles", "Basic analytics"],
  },
  PRO: {
    key: "PRO", label: "Pro", price: 19, maxActiveCharts: null, // null = unlimited
    allTemplates: true, customization: true, recommendations: true, advancedAnalytics: true,
    features: ["Unlimited size charts", "All templates + Pet & animal charts", "Smart size recommendations", "Advanced analytics"],
  },
};
