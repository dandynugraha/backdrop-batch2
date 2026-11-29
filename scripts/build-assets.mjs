// Konversi PNG hasil ekspor Figma (skala 0.5) -> WebP + generate manifest.
// Pakai: node scripts/build-assets.mjs <dir-png-layer> <dir-png-flat>
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [rawDir, flatDir] = process.argv.slice(2);

// Appendix A.2 — key -> [nodeId, w, h] (ruang 3840)
export const EXPORT_MAP = {
 "1d6cjxh":["4288:4029",3840,2160], "36viqo":["4288:4050",3840,2160], "1o4w0dv":["4288:4260",3840,2160],
 "ivkwf":["4288:4035",3840,2160],
 "1llwp70":["4288:4043",3840,2160], "70y93n":["4288:4064",3840,2160], "1j37qkb":["4288:4106",3840,2160], "1c0cs9t":["4288:4127",3840,2160],
 "1e5y5kh":["4300:6139",311,283], "h2onei":["4300:6161",177,277], "z5gq11":["4289:4007",1962,1807], "26lgun":["4289:4203",1569,226],
 "143xehj":["4296:4007",1212,1394], "q9z6cx":["4296:4079",1143,1429], "1aarud8":["4296:4151",1239,1635], "1krvb8d":["4296:4156",1255,1520],
 "1pqvtnf":["4296:4161",920,377], "wyzm23":["4296:4169",913,391], "b6ckzv":["4296:4177",372,440], "19hxmyi":["4296:4225",406,482],
 "yk7ip0":["4290:4008",2700,1250], "1lxqos":["4290:4029",2600,1150], "ydvob":["4290:4115",2600,1150],
 "1cqqp2k":["4290:4030",991,137], "z6v7n":["4290:4374",820,137], "uraajr":["4290:4288",295,137], "f0w3xw":["4290:4972",443,137], "uxjhos":["4292:4007",1108,137],
 "1csn91q":["4290:4032",1386,211], "1h8yfcn":["4290:4033",1378,72],
 "bfo0tj":["4290:4118",2144,267], "15p3z4w":["4290:4119",1504,73],
 "1qmlv48":["4290:4204",2203,396], "cagsss":["4290:4205",2076,72],
 "sow4c8":["4290:4290",993,204], "12v8rm6":["4290:4291",1347,171],
 "1ktwkjl":["4290:4376",2101,265], "w7bjsv":["4290:4377",737,72],
 "1ujirob":["4290:4462",1713,442], "77zyrj":["4290:4463",852,56],
 "1t5kje2":["4290:4537",2002,211], "1j5su68":["4290:4538",1057,155],
 "q39oj7":["4290:4623",1858,395], "u6yrw2":["4290:4624",1971,56],
 "gps5pb":["4290:4709",2156,432], "o12w1p":["4290:4710",1957,72],
 "bm1ah2":["4290:4795",1865,265], "fyfioe":["4290:4796",1383,172],
 "1uc0def":["4290:4888",1317,477], "b7uggw":["4290:4889",1046,56],
 "165br5n":["4290:4974",2095,440], "10qirjm":["4290:4975",1410,172],
 "gvifx1":["4290:4036",428,470], "15x9bcr":["4290:4122",428,470], "1vjir43":["4290:4294",428,470], "bagq68":["4290:4380",428,470],
 "9y7ufi":["4290:4713",428,470], "1xsg2se":["4290:4799",428,470], "1fd4rmz":["4290:4892",428,470], "125baoh":["4290:4978",428,470],
 "1e6yil4":["4290:4077",342,336], "zos8jq":["4290:4163",342,336], "17bkerj":["4290:4754",342,336], "z8h6hq":["4290:4840",342,336],
 "8wawu8":["4290:4082",431,373], "1bmdflf":["4290:4168",431,373], "1chfidt":["4290:4426",431,373], "1a8ut7t":["4290:4759",431,373],
 "876s0x":["4291:4007",1798,2067], "1sosv4c":["4291:4079",1500,1911], "1tjzlwv":["4291:4084",1926,1257],
 "me6bev":["4291:4094",1696,2006], "inzmtg":["4291:4166",1599,1869], "19qy83y":["4291:4171",1926,1257], "1u5un88":["4291:4093",316,118],
 "t3ystl":["4290:4856",401,612], "1f6k1ki":["4292:4009",1532,202],
 "161h0r4":["4292:4010",1044,1214], "1b6ehik":["4292:4081",1018,1194], "1mktb6k":["4292:4152",1018,1194],
 "im7x0l":["4292:4223",1812,1532], "kdorho":["4292:4332",569,839], "6ahi8m":["4292:4339",522,451], "1ifb217":["4292:4350",527,627]
};

// Appendix A.3
const SLIDES = {
 "VT01": [["bg","1d6cjxh",0,0,3840,2160],["frame","ivkwf",0,0,3840,2160],
   ["toga","1e5y5kh",3497,1459,311,283],["medal","h2onei",3443,429,177,277],
   ["lockup","z5gq11",1878,353,1962,1807],["info","26lgun",2089,1663,1569,226],
   ["sbd","143xehj",925,227,1212,1394],["sbd","q9z6cx",107,346,1143,1429],
   ["photo","1aarud8",838,525,1239,1635],["photo","1krvb8d",67,640,1255,1520],
   ["scard","1pqvtnf",152,1506,920,377],["scard","wyzm23",1055,1529,913,391],
   ["stamp","b6ckzv",1903,1334,372,440],["stamp","19hxmyi",1775,141,406,482],
   ["top","1llwp70",0,0,3840,2160]],
 "VT02": [["bg","36viqo"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","1lxqos"],
   ["eyebrow","1cqqp2k",1421,789,991,137],["title","1csn91q",1223,1006,1386,211],["sub","1h8yfcn",1229,1323,1378,72],
   ["stamp","gvifx1"],["seal","1e6yil4"],["toga","8wawu8"],["top","70y93n"]],
 "VT03": [["bg","36viqo"],["frame","ivkwf"],["sbd","me6bev",142,154,1696,2006],["photo","inzmtg",277,291,1599,1869],
   ["scard","19qy83yb",1783,478,1926,1257,{ text: { html: '“How To Be a<br>Good Mentor?”', cls: 'vt03-title' } }],["tape","1u5un88",2604,436,316,118],["top","1j37qkb"]],
 "VT04": [["bg","1d6cjxh"],["frame","ivkwf"],["sbd","876s0x",207,86,1798,2067],["photo","1sosv4c",335,249,1500,1911],
   ["scard","1tjzlwv",1783,478,1926,1257],["tape","1u5un88",2604,436,316,118],["top","70y93n"]],
 "VT05": [["bg","1d6cjxh"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","1cqqp2k",1421,789,991,137],["title","bfo0tj",844,1007,2144,267],["sub","15p3z4w",1168,1323,1504,73],
   ["stamp","15x9bcr"],["seal","zos8jq"],["toga","1bmdflf"],["top","1c0cs9t"]],
 "VT06": [["bg","36viqo"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","1lxqos"],
   ["eyebrow","1cqqp2k",1421,703,991,137],["title","1qmlv48",817,915,2203,396],["sub","cagsss",881,1409,2076,72],
   ["stamp","gvifx1"],["seal","1e6yil4"],["toga","8wawu8"],["top","70y93n"]],
 "VT07": [["bg","1d6cjxh"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","uraajr",1769,739,295,137],["title","sow4c8",1423,964,993,204],["sub","12v8rm6",1246,1273,1347,171],
   ["stamp","1vjir43"],["seal","zos8jq"],["toga","1bmdflf"],["top","70y93n"]],
 "VT08": [["bg","36viqo"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","z6v7n",1507,789,820,137],["title","1ktwkjl",867,1007,2101,265],["sub","w7bjsv",1552,1323,737,72],
   ["stamp","bagq68"],["seal","zos8jq"],["toga","1chfidt"],["top","1j37qkb"]],
 "VT09": [["bg","1d6cjxh"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","z6v7n",1507,703,820,137],["title","1ujirob",1061,916,1713,442],["sub","77zyrj",1495,1409,852,56],
   ["stamp","15x9bcr"],["seal","zos8jq"],["top","1c0cs9t"]],
 "VT10": [["bg","36viqo"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","1lxqos"],
   ["eyebrow","z6v7n",1507,739,820,137],["title","1t5kje2",913,957,2002,211],["sub","1j5su68",1393,1273,1057,155],
   ["stamp","gvifx1"],["seal","1e6yil4"],["toga","8wawu8"],["top","70y93n"]],
 "VT11": [["bg","1d6cjxh"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","z6v7n",1507,703,820,137],["title","q39oj7",987,916,1858,395],["sub","u6yrw2",936,1409,1971,56],
   ["stamp","1vjir43"],["seal","zos8jq"],["toga","1bmdflf"],["top","70y93n"]],
 "VT12": [["bg","1o4w0dv"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","z6v7n",1507,703,820,137],["title","gps5pb",838,924,2156,432],["sub","o12w1p",943,1409,1957,72],
   ["stamp","9y7ufi"],["seal","17bkerj"],["toga","1a8ut7t"],["top","1j37qkb"]],
 "VT13": [["bg","36viqo"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","z6v7n",1507,739,820,137],["title","bm1ah2",983,957,1865,265],["sub","fyfioe",1229,1272,1383,172],
   ["stamp","1xsg2se"],["seal","z8h6hq"],["toga","1a8ut7t"],["medal","t3ystl",341,1200,401,612],["top","1c0cs9t"]],
 "VT14": [["bg","36viqo"],["frame","ivkwf"],["eyebrow","uxjhos",1363,380,1108,137],["cat","1f6k1ki",1150,558,1532,202],
   ["nominee","161h0r4",320,841,1044,1214],["nominee","1b6ehik",1425,818,1018,1194],["nominee","1mktb6k",2447,841,1018,1194],
   ["top","70y93n"]],
 "VT15": [["bg","36viqo"],["frame","ivkwf"],["winner","im7x0l",1014,310,1812,1532],["medal","kdorho",544,990,569,839],
   ["toga","6ahi8m",805,160,522,451],["stamp","1ifb217",2799,1181,527,627],["top","70y93n"]],
 "VT16": [["bg","36viqo"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","z6v7n",1507,656,820,137],["title","1uc0def",1257,874,1317,477],["sub","b7uggw",1398,1456,1046,56],
   ["stamp","1fd4rmz"],["seal","17bkerj"],["toga","1a8ut7t"],["top","1j37qkb"]],
 "VT17": [["bg","1d6cjxh"],["frame","ivkwf"],["shell"],["border","yk7ip0"],["fill","ydvob"],
   ["eyebrow","f0w3xw",1695,653,443,137],["title","165br5n",869,866,2095,440],["sub","10qirjm",1215,1359,1410,172],
   ["stamp","125baoh"],["seal","z8h6hq"],["toga","1a8ut7t"],["top","1c0cs9t"]]
};

const DEF = {
  bg: [0,0,3840,2160], frame: [0,0,3840,2160], top: [0,0,3840,2160],
  shell: [570,470,2700,1250], border: [570,470,2700,1250], fill: [620,520,2600,1150],
  stamp: [2935,309,428,470], seal: [3035,1522,342,336], toga: [330,270,431,373],
};

const TEMPLATE = { VT01:'standby', VT03:'speaker', VT04:'speaker', VT14:'nominee', VT15:'winner' };
const TITLES = {
  VT01:'Standby / Open Gate', VT02:'Pembukaan Sesi 1', VT03:'How To Be a Good Mentor? — Rino', VT04:'Era of Multi-Identity — Restu',
  VT05:'Tanya Jawab', VT06:'Penyerahan Sertifikat Pembicara', VT07:'ISHOMA', VT08:'Pembukaan Sesi 2: Graduation Night',
  VT09:'Indonesia Raya & Hymne IPB', VT10:'Sambutan Ketua', VT11:'Sambutan PRPM & Pembina', VT12:'Laporan Pertanggungjawaban',
  VT13:'Awarding Night', VT14:'Awarding: Nominasi (template)', VT15:'Awarding: Pemenang (template)', VT16:'Pembagian Sertifikat',
  VT17:'Dokumentasi & Penutup',
};

function resolve(slides) {
  const out = {};
  for (const [id, layers] of Object.entries(slides)) {
    out[id] = {
      title: TITLES[id] || id,
      template: TEMPLATE[id] || 'card',
      layers: layers.map(([kind, key, x, y, w, h, extra]) => {
        const r = x === undefined ? DEF[kind] : [x, y, w, h];
        if (!r) throw new Error(`no default for ${id}/${kind}`);
        const l = { kind, x: r[0], y: r[1], w: r[2], h: r[3] };
        if (key) l.key = key;
        if (extra) Object.assign(l, extra);
        return l;
      }),
    };
  }
  return out;
}

const manifest = {
  version: 1,
  stage: { w: 3840, h: 2160 },
  generated: new Date().toISOString(),
  slides: resolve(SLIDES),
  videos: {
    'indonesia-raya': { title: 'Indonesia Raya', src: 'assets/video/indonesia-raya.mp4', dur: 109.4, poster: 'VT09' },
    'himne-ipb': { title: 'Himne IPB', src: 'assets/video/himne-ipb.mp4', dur: 113.1, poster: 'VT09' },
  },
  // sertifikat awarding (scripts/build-certs.mjs), 2000x1414
  certs: {
    aw01: { title: 'Muhammad Ihsan Attahlah Shidiq', award: 'Rona Terbaik · Bisnis dan Analisis Strategi', src: 'assets/cert/aw01.webp', thumb: 'assets/cert/aw01-t.webp' },
    aw02: { title: 'Hanisa Ramania', award: 'Rona Terbaik · Desain dan Visual Kreatif', src: 'assets/cert/aw02.webp', thumb: 'assets/cert/aw02-t.webp' },
    aw03: { title: 'Cepi Agustian', award: 'Rona Terbaik · Penulisan Ilmiah', src: 'assets/cert/aw03.webp', thumb: 'assets/cert/aw03-t.webp' },
    aw04: { title: 'Oktaviani Eka Putri', award: 'Rona Terbaik · Olimpiade Sains', src: 'assets/cert/aw04.webp', thumb: 'assets/cert/aw04-t.webp' },
    aw05: { title: 'Finastika Khoirunnisa', award: 'Aksara Terbaik', src: 'assets/cert/aw05.webp', thumb: 'assets/cert/aw05-t.webp' },
  },
};

// mode per slide dari hasil verify (kalau ada)
try {
  const v = JSON.parse(await fs.readFile(path.join(ROOT, 'scripts/verify-result.json'), 'utf8'));
  for (const [id, r] of Object.entries(v)) if (r.fail && manifest.slides[id]) manifest.slides[id].mode = 'flat';
} catch {}

if (rawDir) {
  await fs.mkdir(path.join(ROOT, 'assets/layers'), { recursive: true });
  const bgKeys = new Set(Object.values(SLIDES).flat().filter(l => l[0] === 'bg').map(l => l[1]));
  for (const key of Object.keys(EXPORT_MAP)) {
    const src = path.join(rawDir, key + '.png');
    const dst = path.join(ROOT, 'assets/layers', key + '.webp');
    const img = sharp(src);
    if (bgKeys.has(key)) await img.removeAlpha().webp({ quality: 82 }).toFile(dst);
    else await img.webp({ quality: 88, alphaQuality: 100 }).toFile(dst);
  }
  console.log('layers ok');
}
if (flatDir) {
  await fs.mkdir(path.join(ROOT, 'assets/flat'), { recursive: true });
  await fs.mkdir(path.join(ROOT, 'assets/thumb'), { recursive: true });
  for (const id of Object.keys(SLIDES)) {
    const src = path.join(flatDir, id + '.png');
    await sharp(src).removeAlpha().webp({ quality: 82 }).toFile(path.join(ROOT, 'assets/flat', id + '.webp'));
    await sharp(src).resize(480, 270).removeAlpha().webp({ quality: 72 }).toFile(path.join(ROOT, 'assets/thumb', id + '.webp'));
  }
  console.log('flat ok');
}

await fs.writeFile(path.join(ROOT, 'assets/manifest.json'), JSON.stringify(manifest, null, 1));
await fs.writeFile(path.join(ROOT, 'assets/manifest.js'), 'window.BD_MANIFEST=' + JSON.stringify(manifest) + ';\n');
const rundown = JSON.parse(await fs.readFile(path.join(ROOT, 'data/rundown.default.json'), 'utf8'));
await fs.writeFile(path.join(ROOT, 'data/rundown.default.js'), 'window.BD_RUNDOWN_DEFAULT=' + JSON.stringify(rundown) + ';\n');

// daftar precache untuk service worker
const files = [];
async function walk(d) {
  for (const e of await fs.readdir(path.join(ROOT, d), { withFileTypes: true })) {
    const p = d + '/' + e.name;
    if (e.isDirectory()) await walk(p); else files.push(p);
  }
}
for (const d of ['css', 'js', 'vendor', 'data', 'assets/layers', 'assets/flat', 'assets/thumb', 'assets/fonts', 'assets/fx', 'assets/cert']) {
  try { await walk(d); } catch {}
}
files.push('assets/manifest.js', 'assets/manifest.json', 'index.html', 'control.html', './');
const ver = Date.now().toString(36);
await fs.writeFile(path.join(ROOT, 'precache.js'),
  `self.BD_CACHE_VERSION=${JSON.stringify(ver)};\nself.BD_PRECACHE=${JSON.stringify([...new Set(files)].filter(f => !f.endsWith('.json') || f.startsWith('data/') || f.startsWith('assets/manifest')))};\n`);
console.log('manifest + precache ok,', files.length, 'files');
