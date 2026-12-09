const DIAGRAM_SVGS = {
  CLOTHING:
    '<svg width="150" height="135" viewBox="0 0 160 140" fill="none">' +
    '<path d="M58 14L40 24L22 84L36 88L48 48V126H112V48L124 88L138 84L120 24L102 14C96 22 64 22 58 14Z" stroke="#29251F" stroke-width="1.4" fill="#FFFFFF"/>' +
    '<path d="M58 14L80 24L102 14M80 24V126" stroke="#29251F" stroke-width="1.1"/>' +
    '<path d="M48 54H112" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="80" cy="54" r="8" fill="#900B32"/><text x="80" y="58" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">1</text>' +
    '<path d="M48 84H112" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="80" cy="84" r="8" fill="#900B32"/><text x="80" y="88" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">2</text>' +
    '<path d="M126 26V124" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="138" cy="76" r="8" fill="#900B32"/><text x="138" y="80" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">3</text>' +
    "</svg>",

  SHOES:
    '<svg width="150" height="135" viewBox="0 0 160 140" fill="none">' +
    // Wall & paper floor lines
    '<path d="M22 18V104M14 104H148" stroke="#29251F" stroke-width="1.4" stroke-linecap="round"/>' +
    '<path d="M16 26L22 20M16 40L22 34M16 54L22 48" stroke="#29251F" stroke-width="1" opacity="0.45"/>' +
    // Side-profile sneaker / shoe silhouette against wall at x=22
    '<path d="M24 94C24 80 25 56 30 48C34 52 44 56 54 50L62 42C68 54 84 66 106 72C122 76 134 81 136 90C137 96 133 102 124 102H32C26 102 24 99 24 94Z" stroke="#29251F" stroke-width="1.4" fill="#FFFFFF" stroke-linejoin="round"/>' +
    // Sole & laces detail
    '<path d="M25 94H135M70 54L80 51M78 60L88 57M86 66L96 63" stroke="#29251F" stroke-width="1.1" stroke-linecap="round"/>' +
    // 1: Heel against wall
    '<path d="M22 30V98" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="22" cy="30" r="8" fill="#900B32"/><text x="22" y="34" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">1</text>' +
    // 2: Heel-to-toe foot length line
    '<path d="M22 120H136M22 114V126M136 114V126" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="79" cy="120" r="8" fill="#900B32"/><text x="79" y="124" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">2</text>' +
    // 3: Longest toe mark
    '<path d="M136 60V104" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="136" cy="54" r="8" fill="#900B32"/><text x="136" y="58" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">3</text>' +
    "</svg>",

  RING:
    '<svg width="150" height="135" viewBox="0 0 160 140" fill="none">' +
    // Ring outer & inner band
    '<circle cx="80" cy="64" r="42" stroke="#29251F" stroke-width="1.4" fill="#FFFFFF"/>' +
    '<circle cx="80" cy="64" r="26" stroke="#29251F" stroke-width="1.4" fill="#F8F5EF"/>' +
    '<path d="M52 38C60 30 72 27 84 28" stroke="#29251F" stroke-width="1" opacity="0.45" stroke-linecap="round"/>' +
    // 1: Circumference wrap around ring
    '<circle cx="80" cy="64" r="50" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="122" cy="34" r="8" fill="#900B32"/><text x="122" y="38" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">1</text>' +
    // 2: Inner diameter across center
    '<path d="M54 64H106M54 58V70M106 58V70" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="80" cy="64" r="8" fill="#900B32"/><text x="80" y="68" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">2</text>' +
    // 3: Band width / finger fit note
    '<path d="M80 90V116" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="80" cy="124" r="8" fill="#900B32"/><text x="80" y="128" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">3</text>' +
    "</svg>",

  BRA:
    '<svg width="150" height="135" viewBox="0 0 160 140" fill="none">' +
    // Shoulder straps & bra cups + band
    '<path d="M46 22L44 54M114 22L116 54" stroke="#29251F" stroke-width="1.4" stroke-linecap="round"/>' +
    '<path d="M24 72L44 54C56 54 70 64 80 76C90 64 104 54 116 54L136 72V96H24V72Z" stroke="#29251F" stroke-width="1.4" fill="#FFFFFF" stroke-linejoin="round"/>' +
    '<path d="M24 88H136" stroke="#29251F" stroke-width="1.1"/>' +
    // 1: Underbust band
    '<path d="M24 96H136" stroke="#900B32" stroke-width="1.4" stroke-dasharray="3 3"/>' +
    '<circle cx="80" cy="108" r="8" fill="#900B32"/><text x="80" y="112" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">1</text>' +
    // 2: Fullest bust
    '<path d="M30 70H130" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="80" cy="70" r="8" fill="#900B32"/><text x="80" y="74" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">2</text>' +
    // 3: Cup size difference
    '<path d="M144 68V96" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="144" cy="58" r="8" fill="#900B32"/><text x="144" y="62" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">3</text>' +
    "</svg>",

  PETS:
    '<svg width="150" height="135" viewBox="0 0 160 140" fill="none">' +
    // Standing dog side profile
    '<path d="M36 42L42 26L50 38L58 40L64 56H112C122 56 128 48 134 42L136 46C132 54 126 60 120 64V116H110V86H64V116H54V74L44 68C34 68 24 66 22 58C20 52 26 44 36 42Z" stroke="#29251F" stroke-width="1.4" fill="#FFFFFF" stroke-linejoin="round"/>' +
    // 1: Neck collar
    '<path d="M46 42L58 64" stroke="#900B32" stroke-width="1.4" stroke-dasharray="3 3"/>' +
    '<circle cx="44" cy="36" r="8" fill="#900B32"/><text x="44" y="40" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">1</text>' +
    // 2: Chest girth behind front legs
    '<path d="M74 56V90" stroke="#900B32" stroke-width="1.4" stroke-dasharray="3 3"/>' +
    '<circle cx="74" cy="78" r="8" fill="#900B32"/><text x="74" y="82" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">2</text>' +
    // 3: Back length neck to tail
    '<path d="M58 46H118" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="88" cy="40" r="8" fill="#900B32"/><text x="88" y="44" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">3</text>' +
    "</svg>",

  KIDS:
    '<svg width="150" height="135" viewBox="0 0 160 140" fill="none">' +
    // Height scale bar on left
    '<path d="M22 18V124M18 18H26M18 124H26" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="22" cy="70" r="8" fill="#900B32"/><text x="22" y="74" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">1</text>' +
    // Kid shirt outline
    '<path d="M74 22L54 32L38 72L50 76L60 52V122H120V52L130 76L142 72L126 32L106 22C100 30 80 30 74 22Z" stroke="#29251F" stroke-width="1.4" fill="#FFFFFF"/>' +
    // 2: Chest
    '<path d="M60 58H120" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="90" cy="58" r="8" fill="#900B32"/><text x="90" y="62" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">2</text>' +
    // 3: Waist
    '<path d="M60 90H120" stroke="#900B32" stroke-width="1.3" stroke-dasharray="3 3"/>' +
    '<circle cx="90" cy="90" r="8" fill="#900B32"/><text x="90" y="94" text-anchor="middle" fill="#F8F5EF" font-size="10" font-weight="600">3</text>' +
    "</svg>",
};

export function detectDiagramCategory(chart) {
  const cat = String(chart?.category || "").toUpperCase();
  if (["SHOES", "RING", "BRA", "PETS", "KIDS"].includes(cat)) return cat;
  if (cat === "MENS" || cat === "WOMENS") return "CLOTHING";

  const tpl = String(chart?.templateKey || "").toLowerCase();
  if (tpl === "shoes") return "SHOES";
  if (tpl === "ring") return "RING";
  if (tpl === "bra") return "BRA";
  if (tpl === "kids") return "KIDS";
  if (tpl.includes("dog") || tpl.includes("cat") || tpl.includes("pet")) {
    return "PETS";
  }

  const colText = (chart?.columns || []).map((c) => c.label || "").join(" ");
  const text = `${chart?.name || ""} ${chart?.howToMeasure || ""} ${colText}`.toLowerCase();

  if (/\b(shoe|shoes|foot|feet|heel|longest toe|sneaker|boot|footwear)\b/.test(text)) {
    return "SHOES";
  }
  if (/\b(ring|rings|finger|inner diameter|circumference)\b/.test(text)) {
    return "RING";
  }
  if (/\b(bra|underbust|ribcage|cup)\b/.test(text)) {
    return "BRA";
  }
  if (/\b(dog|cat|pet|collar|harness|tail|paw)\b/.test(text)) {
    return "PETS";
  }
  if (/\b(kid|kids|child|children)\b/.test(text)) {
    return "KIDS";
  }

  return "CLOTHING";
}

export function getDiagramSvg(chart) {
  const key = detectDiagramCategory(chart);
  return DIAGRAM_SVGS[key] || DIAGRAM_SVGS.CLOTHING;
}

