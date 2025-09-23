/*
  OCR hospitals logos and update config/hospitals.json
  - Extract short arabic/english names (<= 4 كلمات تقريباً) مع تصحيح بسيط
  - إن لم يوجد نص بلغة، نحاول استنتاجها من الأخرى أو من اسم الملف
  - إزالة الشرطات والرموز غير الضرورية، باستثناء "- المدينة"
*/

const fs = require('fs');
const path = require('path');
const Tesseract = require('tesseract.js');

const ROOT = path.join(__dirname, '..');
const IMAGES_DIR = path.join(ROOT, 'images');
const CONFIG_DIR = path.join(ROOT, 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'hospitals.json');
const OVERRIDES_FILE = path.join(CONFIG_DIR, 'hospital_overrides.json');

function readHospitalsIndexByImage() {
  try {
    if (!fs.existsSync(CONFIG_FILE)) return {};
    const arr = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    const map = {};
    for (const it of arr) {
      if (it && it.image) {
        map[it.image] = { arabic: it.arabic || '', english: it.english || '' };
      }
    }
    return map;
  } catch (_) { return {}; }
}

function loadOverrides(imageFiles) {
  const existingMap = readHospitalsIndexByImage();
  try {
    if (fs.existsSync(OVERRIDES_FILE)) {
      const raw = fs.readFileSync(OVERRIDES_FILE, 'utf-8');
      const data = JSON.parse(raw);
      // Ensure keys exist for all images and prefill blank entries from hospitals.json
      let changed = false;
      for (const f of imageFiles) {
        if (!data[f]) { data[f] = { arabic: '', english: '' }; changed = true; }
        const cur = data[f];
        if (cur && !cur.arabic && !cur.english && existingMap[f]) {
          data[f] = { ...existingMap[f] };
          changed = true;
        }
      }
      if (changed) fs.writeFileSync(OVERRIDES_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return data;
    }
  } catch (e) {}
  // Create template prefilling from hospitals.json
  const template = {};
  for (const f of imageFiles) template[f] = existingMap[f] ? { ...existingMap[f] } : { arabic: '', english: '' };
  if (!fs.existsSync(CONFIG_DIR)) fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(OVERRIDES_FILE, JSON.stringify(template, null, 2), 'utf-8');
  console.log(`Created overrides template at ${OVERRIDES_FILE}`);
  return template;
}

function applyManualOverride(overrides, file) {
  if (!overrides) return null;
  const o = overrides[file];
  if (!o) return null;
  const ar = normalizeSpaces((o.arabic || '').toString());
  const en = normalizeSpaces((o.english || '').toString());
  if (!ar && !en) return null; // empty entry → ignore
  return { ar: ar || en, en: en || ar };
}

const allowedExts = new Set(['.png', '.jpg', '.jpeg', '.webp']);

// تصحيح شائع إنجليزي
const enFixes = [
  [/\bhealt\b/gi, 'health'],
  [/\bhealtcare\b/gi, 'health care'],
  [/\bmid\b/gi, 'med'],
  [/\bkhale?d\b/gi, 'Khaled'],
  [/\bdr\.?\b/gi, 'Dr.'],
  [/\balfaqih\b/gi, 'Alfaqih'],
  [/\bfaqi?h\b/gi, 'Faqih'],
];

// تصحيح شائع عربي
const arFixes = [
  [/\bمستوصف\b/g, 'مجمع'],
  [/\bهيالت\b/g, 'الطبية'],
  [/\bهيلث\b/g, 'هيلث'],
];

function normalizeSpaces(s) {
  return s.replace(/[\s\u00A0]+/g, ' ').trim();
}

function stripUnwanted(s) {
  // إزالة معظم العلامات باستثناء الشرطة المحتملة قبل المدينة
  return s.replace(/[\u200f\u200e]/g, '').replace(/[\(\)\[\],_+*/\\|:;"'`~^]+/g, ' ').replace(/\s+-\s+(?=\S)/g, ' - ').replace(/\s{2,}/g, ' ').trim();
}

function limitWords(s, maxWords = 4) {
  const words = s.split(/\s+/).filter(Boolean);
  return words.slice(0, maxWords).join(' ');
}

function applyFixes(s, fixes) {
  let out = s;
  for (const [re, repl] of fixes) out = out.replace(re, repl);
  return normalizeSpaces(out);
}

function titleCaseEN(s) {
  return s.split(' ').map(w => {
    if (!w) return w;
    const lower = w.toLowerCase();
    if (lower === 'dr.' || lower === 'of' || lower === 'and') return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    // Keep tokens like Al-Iman as is for first letter and after hyphen
    if (/^[A-Za-z]+-[A-Za-z]+$/.test(w)) {
      const [a, b] = w.split('-');
      return a.charAt(0).toUpperCase() + a.slice(1).toLowerCase() + '-' + b.charAt(0).toUpperCase() + b.slice(1).toLowerCase();
    }
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }).join(' ');
}

function normalizeEnglishAlStyle(s) {
  if (!s) return s;
  let out = s;
  // Normalize various "Al "/"AL " to "Al-"
  out = out.replace(/\bAL\s+/g, 'Al-').replace(/\bAl\s+/g, 'Al-');
  // Avoid double hyphens or spaces
  out = out.replace(/Al--/g, 'Al-').replace(/Al-\s+/g, 'Al-');
  return out;
}

function fallbackFromFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  const cleaned = stripUnwanted(base.replace(/[_-]+/g, ' '));
  const en = titleCaseEN(limitWords(cleaned));
  const ar = limitWords(cleaned);
  return { ar, en };
}

async function ocrImage(fullPath) {
  try {
    const { data } = await Tesseract.recognize(fullPath, 'ara+eng', { logger: () => {} });
    const text = normalizeSpaces(data.text || '');
    return text;
  } catch (e) {
    return '';
  }
}

function splitArabicEnglish(text) {
  const ar = normalizeSpaces((text.match(/[\u0600-\u06FF\s]+/g) || []).join(' '));
  const en = normalizeSpaces((text.match(/[A-Za-z\s\.]+/g) || []).join(' '));
  return { ar, en };
}

async function main() {
  const args = new Set(process.argv.slice(2));

  if (!fs.existsSync(IMAGES_DIR)) {
    console.error('images directory missing');
    process.exit(1);
  }
  if (!fs.existsSync(CONFIG_DIR)) fs.mkdirSync(CONFIG_DIR, { recursive: true });

  const files = fs.readdirSync(IMAGES_DIR).filter(f => allowedExts.has(path.extname(f).toLowerCase())).sort();
  const top = files.slice(0, 182);

  // Always load/create overrides (prefill from hospitals.json when possible)
  const overrides = loadOverrides(top);

  // If only initializing overrides, exit now without touching hospitals.json
  if (args.has('--init-overrides')) {
    console.log('Initialized/updated hospital_overrides.json. Skipping hospitals.json write.');
    return;
  }

  const result = [];
  for (const file of top) {
    const manual = applyManualOverride(overrides, file);
    if (manual) {
      // احترام التسمية اليدوية بالكامل بدون أي تعديل نمطي
      result.push({ arabic: manual.ar, english: manual.en, image: file });
      continue;
    }

    const full = path.join(IMAGES_DIR, file);
    const raw = await ocrImage(full);
    let { ar, en } = splitArabicEnglish(raw);

    if (!ar && !en) {
      const fb = fallbackFromFilename(file);
      ar = fb.ar; en = fb.en;
    }

    // تصحيحات
    if (en) en = applyFixes(en, enFixes);
    if (ar) ar = applyFixes(ar, arFixes);

    // حدود الكلمات
    ar = limitWords(stripUnwanted(ar));
    en = limitWords(stripUnwanted(en));
    en = normalizeEnglishAlStyle(en);
    en = titleCaseEN(en);

    // حالات خاصة مطلوبة
    if (/سليمان\s*الفقيه|الفقية|الفقيه/.test(ar) || /sulaiman|sulayman|faq/i.test(en)) {
      ar = 'مستشفيات د. سليمان الفقيه';
      en = 'Dr. Sulaiman Alfaqih Medical Groups';
    }

    // إذا إحدى اللغتين فارغة، استنتج من الأخرى
    if (!ar && en) ar = en;
    if (!en && ar) en = ar;

    result.push({ arabic: ar || path.basename(file, path.extname(file)), english: en || path.basename(file, path.extname(file)), image: file });
  }

  fs.writeFileSync(CONFIG_FILE, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`Wrote ${result.length} entries to ${CONFIG_FILE}`);
}

main().catch(err => { console.error(err); process.exit(1); });