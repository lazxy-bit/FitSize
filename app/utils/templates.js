// Starter templates. Values are generic industry-style references: merchants must
// verify them against their own brand's sizing before publishing.
export const CATEGORIES = ["MENS", "WOMENS", "SHOES", "KIDS", "BRA", "RING", "ACCESSORIES", "PETS", "CUSTOM"];

const make = (key, name, category, tier, description, cols, data, howToMeasure) => ({
  key, name, category, tier, description, unit: "CM", howToMeasure,
  columns: cols.map(([id, label, type]) => ({ id, label, type })),
  rows: data.map((vals, i) => ({
    id: `r${i + 1}`,
    cells: Object.fromEntries(cols.map((c, j) => [c[0], String(vals[j])])),
  })),
});

export const TEMPLATES = [
  make("mens", "Men's clothing", "MENS", "FREE", "Tops and jackets with US and EU conversion.",
    [["size", "Size", "size"], ["us", "US", "size"], ["eu", "EU", "size"], ["chest", "Chest", "measure"], ["waist", "Waist", "measure"], ["hips", "Hips", "measure"]],
    [["XS", "34", "44", "81-86", "66-71", "86-91"], ["S", "36", "46", "86-91", "71-76", "91-96"], ["M", "38", "48", "91-97", "76-82", "97-102"],
     ["L", "40", "50", "97-104", "82-89", "102-109"], ["XL", "42", "52", "104-112", "89-97", "109-117"], ["XXL", "44", "54", "112-120", "97-105", "117-125"]],
    "Chest: wrap the tape around the fullest part of your chest, under your arms.\nWaist: measure around your natural waistline, the narrowest part of your torso.\nHips: measure around the fullest part of your hips.\nKeep the tape snug but not tight and stand relaxed."),
  make("womens", "Women's clothing", "WOMENS", "FREE", "Dresses, tops and bottoms with US, UK and EU sizes.",
    [["size", "Size", "size"], ["us", "US", "size"], ["uk", "UK", "size"], ["eu", "EU", "size"], ["bust", "Bust", "measure"], ["waist", "Waist", "measure"], ["hips", "Hips", "measure"]],
    [["XS", "0-2", "6", "34", "78-82", "60-64", "86-90"], ["S", "4-6", "8-10", "36-38", "82-90", "64-70", "90-97"], ["M", "8-10", "12-14", "40-42", "90-98", "70-77", "97-104"],
     ["L", "12-14", "16-18", "44-46", "98-108", "77-87", "104-113"], ["XL", "16-18", "20-22", "48-50", "108-118", "87-97", "113-123"]],
    "Bust: measure around the fullest part of your bust.\nWaist: measure around the narrowest part of your waist.\nHips: measure around the fullest part of your hips.\nWear light clothing and keep the tape level."),
  make("shoes", "Shoes", "SHOES", "FREE", "Foot length with US, UK and EU conversion.",
    [["usm", "US Men", "size"], ["usw", "US Women", "size"], ["uk", "UK", "size"], ["eu", "EU", "size"], ["foot", "Foot length", "measure"]],
    [["6", "7.5", "5.5", "39", "24"], ["7", "8.5", "6", "40", "24.8"], ["8", "9.5", "7", "41", "25.7"], ["9", "10.5", "8", "42.5", "26.5"],
     ["10", "11.5", "9", "44", "27.3"], ["11", "12.5", "10", "45", "28.2"], ["12", "13.5", "11", "46", "29"]],
    "Stand on a sheet of paper with your heel against a wall.\nMark the tip of your longest toe and measure from the wall to the mark.\nMeasure both feet and use the larger value. Measure in the evening when feet are largest."),
  make("kids", "Kids clothing", "KIDS", "BASIC", "Sizing by age, height, chest and waist.",
    [["age", "Age", "size"], ["height", "Height", "measure"], ["chest", "Chest", "measure"], ["waist", "Waist", "measure"]],
    [["2-3 years", "92-98", "52-54", "51-53"], ["4-5 years", "104-110", "56-58", "53-55"], ["6-7 years", "116-122", "60-62", "55-57"],
     ["8-9 years", "128-134", "64-66", "57-59"], ["10-11 years", "140-146", "68-72", "59-61"], ["12-13 years", "152-158", "76-80", "61-65"]],
    "Height: have your child stand straight against a wall without shoes and measure to the top of the head.\nChest: measure around the fullest part of the chest.\nWaist: measure around the natural waistline.\nIf between sizes, choose the larger size."),
  make("bra", "Bra sizes", "BRA", "BASIC", "Band sizes with US, EU and UK conversion.",
    [["us", "US band", "size"], ["eu", "EU band", "size"], ["uk", "UK band", "size"], ["under", "Underbust", "measure"]],
    [["30", "65", "30", "63-67"], ["32", "70", "32", "68-72"], ["34", "75", "34", "73-77"], ["36", "80", "36", "78-82"], ["38", "85", "38", "83-87"], ["40", "90", "40", "88-92"]],
    "Band: measure snugly around your ribcage directly under your bust.\nBust: measure around the fullest part of your bust.\nCup (US): subtract the band measurement from the bust measurement. About 2.5 cm = A, 5 cm = B, 7.5 cm = C, 10 cm = D, and so on."),
  make("ring", "Ring sizes", "RING", "BASIC", "Inner diameter and circumference with US, UK and EU sizes.",
    [["us", "US", "size"], ["uk", "UK", "size"], ["eu", "EU", "size"], ["dia", "Inner diameter", "measure"], ["circ", "Circumference", "measure"]],
    [["5", "J 1/2", "49", "1.57", "4.93"], ["6", "L 1/2", "52", "1.65", "5.18"], ["7", "N 1/2", "54", "1.73", "5.44"], ["8", "P 1/2", "57", "1.81", "5.7"], ["9", "R 1/2", "59", "1.89", "5.95"], ["10", "T 1/2", "62", "1.98", "6.21"]],
    "Wrap a thin strip of paper or string around the base of your finger.\nMark where it overlaps and measure the length: that is your circumference.\nMeasure at the end of the day and avoid cold hands, which shrink fingers."),
  make("dog_clothing", "Dog clothing", "PETS", "PRO", "Coats, sweaters and vests by neck, chest, back length and weight.",
    [["size", "Size", "size"], ["neck", "Neck", "measure"], ["chest", "Chest", "measure"], ["back", "Back length", "measure"], ["weight", "Weight (kg)", "size"]],
    [["XS", "20-24", "30-35", "20-25", "1.5-3"], ["S", "24-28", "35-42", "25-30", "3-5"], ["M", "28-34", "42-50", "30-38", "5-10"],
     ["L", "34-42", "50-62", "38-48", "10-20"], ["XL", "42-52", "62-76", "48-60", "20-35"]],
    "Neck: measure loosely around the base of your dog's neck where a collar sits.\nChest: measure around the widest part of the ribcage behind the front legs.\nBack length: measure from the base of the neck to the base of the tail."),
  make("cat_clothing", "Cat clothing", "PETS", "PRO", "Sweaters and recovery suits by neck, chest, body length and weight.",
    [["size", "Size", "size"], ["neck", "Neck", "measure"], ["chest", "Chest", "measure"], ["body", "Body length", "measure"], ["weight", "Weight (kg)", "size"]],
    [["XS", "16-19", "24-28", "22-26", "1.5-2.5"], ["S", "19-22", "28-33", "26-30", "2.5-4"], ["M", "22-26", "33-38", "30-35", "4-5.5"],
     ["L", "26-30", "38-44", "35-40", "5.5-7.5"]],
    "Neck: measure gently around the base of your cat's neck, leaving room for two fingers.\nChest: measure around the widest part of the ribcage.\nBody length: measure from the collar line to the base of the tail."),
  make("pet_collars", "Pet collars & harnesses", "PETS", "PRO", "Adjustable collars and harnesses for dogs, cats and small pets.",
    [["size", "Size", "size"], ["neck", "Neck", "measure"], ["chest", "Chest girth", "measure"], ["width", "Strap width", "measure"]],
    [["XS", "20-26", "28-36", "1.5"], ["S", "26-34", "36-46", "2.0"], ["M", "34-44", "46-60", "2.5"], ["L", "44-56", "60-78", "2.5"]],
    "Neck: measure where the collar rests and allow two fingers of breathing room.\nChest girth: measure around the deepest part of the chest behind the front legs."),
];

export const getTemplate = (key) => TEMPLATES.find((t) => t.key === key) || null;

export function templateToChart(t) {
  return {
    name: t.name, category: t.category, templateKey: t.key, unit: t.unit,
    columns: t.columns, rows: t.rows, style: null, howToMeasure: t.howToMeasure,
    recommendEnabled: false, status: "DRAFT",
  };
}

export function blankChart(unit = "CM") {
  return {
    name: "", category: "CUSTOM", templateKey: null, unit,
    columns: [{ id: "size", label: "Size", type: "size" }, { id: "m1", label: "Measurement", type: "measure" }],
    rows: [{ id: "r1", cells: { size: "", m1: "" } }],
    style: null, howToMeasure: "", recommendEnabled: false, status: "DRAFT",
  };
}
