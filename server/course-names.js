function normalizeCourseName(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

// Calendar titles and older saved preferences use abbreviations and prior
// display names. Resolve all of them to the 2026-27 catalog spelling.
const courseAliases = {
  "ap lang": "ap english language and composition",
  "aplang": "ap english language and composition",
  "p lang comp": "ap english language and composition",
  "ap language": "ap english language and composition",
  "ap english language": "ap english language and composition",
  "ap english language": "ap english language and composition",
  "ap lit": "ap english literature and composition",
  "ap literature": "ap english literature and composition",
  "ap english literature": "ap english literature and composition",
  "ap macro": "ap macroeconomics",
  "ap micro": "ap microeconomics",
  "ap chem": "ap chemistry",
  "ap psych": "ap psychology",
  "ap gov": "ap us government and politics",
  "ap government": "ap us government and politics",
  "ap us government": "ap us government and politics",
  "ap stats": "ap statistics",
  "apush": "ap united states history",
  "ap us history": "ap united states history",
  "ap government": "ap us government and politics",
  "ap united states government and politics": "ap us government and politics",
  "algebra 1 honors": "algebra i honors",
  "algebra i": "algebra i honors",
  "algebra 1": "algebra i honors",
  "algebra 2": "algebra ii trigonometry honors",
  "algebra ii": "algebra ii trigonometry honors",
  "math analysis i": "math analysis i honors",
  "math analysis i honors": "math analysis i honors",
  "math analysis 1": "math analysis i honors",
  "ma1": "math analysis i honors",
  "ma 1": "math analysis i honors",
  "ma i": "math analysis i honors",
  "math analysis ii": "math analysis ii honors",
  "math analysis ii honors": "math analysis ii honors",
  "math analysis 2": "math analysis ii honors",
  "ma2": "math analysis ii honors",
  "ma 2": "math analysis ii honors",
  "maii": "math analysis ii honors",
  "ma ii": "math analysis ii honors",
  "geometry": "geometry honors",
  "geometry honors": "geometry honors",
  "pre calculus": "pre calculus honors",
  "pre calculus honors": "pre calculus honors",
  "calculus iii": "mat 397 calculus iii",
  "calc iii": "mat 397 calculus iii",
  "mat 397": "mat 397 calculus iii",
  "english ii": "english ii honors",
  "english 2": "english ii honors",
  "english 10": "english ii honors",
  "english iii": "english iii honors",
  "english 3": "english iii honors",
  "english iv": "english iv honors",
  "english 4": "english iv honors",
  "calculus ab": "ap calculus ab",
  "calculus bc": "ap calculus bc",
  "chemistry": "chemistry honors",
  "thermochemistry": "chemistry honors",
  "honors physics": "physics honors",
  "physics h": "physics honors",
  "ap physics c e and m": "ap physics c electricity and magnetism",
  "ap physics c e m": "ap physics c electricity and magnetism",
  "ap physics c electromagnetism": "ap physics c electricity and magnetism",
  "ap physics c electricity and magnetism": "ap physics c electricity and magnetism",
  "spanish 1": "spanish i",
  "spanish 2": "spanish ii",
  "spanish 3": "spanish iii honors",
  "spanish iii": "spanish iii honors",
  "health": "health and wellness",
  "nutrition": "nutrition food and health",
  "apparel design": "apparel design i",
  "spanish 3 honors": "spanish iii honors",
  "spa 201 intermediate spanish": "spa 201 intermediate spanish",
  "spa201": "spa 201 intermediate spanish",
  "spa 201": "spa 201 intermediate spanish",
  "french iii": "french iii honors",
  "fre 201": "french 201 intermediate french",
  "french 201": "french 201 intermediate french",
  "digital media": "intro to digital media",
  "intro to digital media": "intro to digital media",
  "introduction to digital media": "intro to digital media",
  "intro to business": "introduction to business management",
  "intro to bus": "introduction to business management",
  "us history i honors": "u s history i honors",
  "us history i": "u s history i honors",
  "us history ii honors": "u s history ii honors",
  "us history ii": "u s history ii honors",
  "united states history i": "u s history i honors",
  "united states history ii": "u s history ii honors",
  "global studies": "global studies honors",
  "introduction to research and financial literacy": "intro to research and financial literacy",
  "intro to research and financial literacy": "intro to research and financial literacy",
  "forensic science": "che 113 forensic science",
  "intro to law and justice": "introduction to law and justice",
  "introduction to law and justice": "introduction to law and justice",
  "american film financial literacy": "american film financial literacy",
  "soc 101 introduction to sociology": "soc 101 introduction to sociology",
  "introduction to sociology": "soc 101 introduction to sociology",
  "the global challenge": "the global challenge",
  "global challenge": "the global challenge",
  "wgs 101 women s and gender studies": "wgs 101 women s and gender studies",
  "financial markets and financial institutions": "fin 218 financial markets and institutions",
  "financial markets and institutions": "fin 218 financial markets and institutions",
  "fmfi": "fin 218 financial markets and institutions",
  "fmai": "fin 218 financial markets and institutions",
  "financial accounting": "acc 151 introduction to financial accounting",
  "accounting": "acc 151 introduction to financial accounting",
  "business analytics": "mgmt 116 quantitative analysis with application for business",
  "forensic science": "che 113 forensic science",
  "intro to law and justice": "introduction to law and justice"
};

function canonicalCourse(value) {
  const normalized = normalizeCourseName(value);
  return courseAliases[normalized] || normalized;
}

module.exports = { normalizeCourseName, canonicalCourse };




