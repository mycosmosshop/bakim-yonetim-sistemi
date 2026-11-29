// Tarayıcı depolaması doluyken (QuotaExceededError) save() buluta yazmayı sürdürmeli, açılış durmamalı (Edge, 26.11.2026).
// 30.11.2026: db önbelleği IndexedDB'ye taşındı; IndexedDB yazılamazsa eski localStorage yolu denenir.
// Bulut OKUNAMAZSA (cloudPull=false) yerel/örnek veri buluta YAZILMAMALI.
//   node test_kota_dolu.cjs
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/bakim_yonetim_sistemi.html', 'utf8');
const kes = (a, b) => { const i = src.indexOf(a); assert(i >= 0, 'yok: ' + a); return src.slice(i, src.indexOf(b, i) + b.length); };
const kod = kes('let _lsUyarildi=false;', '\n}') + '\n' + kes('function _lsYaz(k, v){', '\n}') + '\n'
  + kes('function _dbOnbellekYaz(){', '\n}') + '\n' + kes('function save(){', '\n}');
const tik = () => new Promise(r => setImmediate(r));
(async () => {
  for (const idbCalisir of [true, false]) {
    let silinen = [], bulut = 0, uyari = 0, idbYazilan = [];
    const ls = { setItem: () => { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }, removeItem: k => silinen.push(k) };
    const _idb = { yaz: (k, v) => idbCalisir ? (idbYazilan.push(k), Promise.resolve()) : Promise.reject(new Error('idb yok')) };
    const f = new Function('localStorage', '_idb', 'canWrite', 'toast', 'logActivity', 'scheduleCloudSync', '_bakimAnlikPlanla', 'db', 'STORAGE_KEY', 'console',
      kod + '\nreturn {save, _lsYaz};');
    const F = f(ls, _idb, () => true, () => uyari++, () => {}, () => bulut++, () => {}, { machines: [] }, 'cmms_pro_v2', { warn: () => {} });
    assert.doesNotThrow(() => F.save()); F.save(); await tik(); await tik();
    assert.strictEqual(bulut, 2, 'kota doluyken de buluta yazılmalı');
    assert.deepStrictEqual(silinen, ['cmms_pro_v2', 'cmms_pro_v2'], 'ortak alandaki eski kopya boşaltılmalı');
    if (idbCalisir) { assert.deepStrictEqual(idbYazilan, ['cmms_pro_v2', 'cmms_pro_v2']); assert.strictEqual(uyari, 0, 'IndexedDB çalışırken uyarı yok'); }
    else assert.strictEqual(uyari, 1, 'IndexedDB de yoksa uyarı bir kez');
  }
  assert.strictEqual(src.indexOf('localStorage.setItem(STORAGE_KEY,'), -1, 'korumasız önbellek yazımı kalmamalı');
  // Bulut okunamadı ≠ bulut boş
  const pull = kes('async function cloudPull(){', '\n}');
  assert(/if\(error\)\{[^}]*return false;/.test(pull) && /catch\(e\)\{[^}]*return false;/.test(pull), 'okuma hatası false dönmeli');
  const acilis = kes('const cloud = await cloudPull();', 'cloudPush();');
  const hata = acilis.slice(acilis.indexOf('if(cloud === false){'), acilis.indexOf('if(cloud && cloud.db){'));
  assert(hata.length > 0 && hata.includes('return;') && !hata.includes('cloudPush') && hata.includes('cloudReady = false'), 'hata yolunda buluta yazılmamalı');
  assert(acilis.indexOf('if(cloud === false){') < acilis.indexOf('cloudPush()'), 'hata kontrolü push yolundan önce');
  assert.strictEqual((src.match(/[^t] load\(\);/g) || []).length, 0, 'load() artık async; await edilmeli');
  console.log('test tamam');
})().catch(e => { console.error(e); process.exit(1); });
