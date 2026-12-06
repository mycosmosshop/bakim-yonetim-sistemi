// cmms_metrics: lokasyonun ilk kaydından önceki aylar boş yazılmalı (Hendek Kasım 2026'da kuruldu, 2025'ten beri %100 görünüyordu).
//   node test_metrik_lokasyon_baslangic.cjs
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/bakim_yonetim_sistemi.html', 'utf8');
const bas = src.indexOf('function downtimeH('), son = src.indexOf('// KPI evaluation: returns');
const pmc = src.slice(src.indexOf('function _pmcKapsam('), src.indexOf('\nfunction ', src.indexOf('function _pmcKapsam(') + 10));
const syB = src.indexOf('async function syncCmmsMetrics('), sy = src.slice(syB, src.indexOf("console.warn('syncCmmsMetrics', e); }", syB + 2000) + 40);
const db = { machines: [{ id: 'h1', name: 'H1', location: 'H', status: 'active' }],
  failures: [], maintenance: [{ id: 'p1', machineId: 'h1', type: 'preventive', status: 'completed', comp: '2026-11-02', actDur: 2 }], parts: [] };
const yazilan = [];
const sb = { from: () => ({ upsert: async rows => { yazilan.push(...rows); return { error: null }; } }) };
const f = new Function('db', 'sb', 'gLocFilter', 'localStorage', 'cloudPush', 'cloudReady', 'scheduleCloudSync', 'renderDashboard', 'renderAnalytics', 'renderMaint', '_maliyetiErpYaz',
  src.slice(bas, son) + '\n' + pmc + '\n' + sy + '\nvardiyaAyar = {};\nreturn { syncCmmsMetrics };');
const K = f(db, sb, '', { getItem: () => null, setItem: () => {} }, () => {}, false, () => {}, () => {}, () => {}, () => {}, async () => {});
(async () => {
  await K.syncCmmsMetrics();
  const yil = new Date().getFullYear(), ay = (y, m) => yazilan.find(r => r.year === y && r.month === m);
  assert(yazilan.length === 24, 'iki yıl × 12 ay yazılmalı: ' + yazilan.length);
  assert.strictEqual(ay(yil - 1, 6).availability, null, 'kurulumdan önceki ay boş olmalı');
  assert.strictEqual(ay(2026, 10).availability, null, 'Ekim 2026 (kurulumdan önce) boş olmalı');
  assert.strictEqual(ay(2026, 11).availability, 100, 'Kasım 2026 ölçülür');
  console.log('✔ kurulumdan önceki aylar boş, Kasım 2026:', ay(2026, 11).availability, '/ PMC', ay(2026, 11).pmc);
})().catch(e => { console.error(e.message); process.exit(1); });
