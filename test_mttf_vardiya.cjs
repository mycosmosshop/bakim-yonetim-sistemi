// MTTF vardiya saatiyle mi + tesis kullanılabilirliği duruş varken %100'e yuvarlanmıyor mu (Hendek, 06.12.2026).
//   node test_mttf_vardiya.cjs
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/bakim_yonetim_sistemi.html', 'utf8');
const bas = src.indexOf('function downtimeH('), son = src.indexOf('// KPI evaluation: returns');
const pmc = src.slice(src.indexOf('function _pmcKapsam('), src.indexOf('\nfunction ', src.indexOf('function _pmcKapsam(') + 10));
// 9 makine, A lokasyonu (10 sa/gün, 5 gün/hafta); m0 02.01 kuruldu, 29.01 10:00'da 0,5 sa arıza
const db = { machines: [...Array(9)].map((_, i) => ({ id: 'm' + i, name: 'M' + i, location: 'A', status: 'active', installDate: '2026-01-02' })).concat([{ id: 'x', name: 'X', location: 'B', status: 'active' }]),
  failures: [{ id: 'f1', machineId: 'm0', status: 'closed', startTime: '2026-01-29T10:00:00', endTime: '2026-01-29T10:30:00' },
    { id: 'f0', machineId: 'x', status: 'closed', startTime: '2025-12-01T10:00:00', endTime: '2025-12-01T11:00:00' }],   // kayıt başı (sansür sınırı) başka lokasyonda
  maintenance: [...Array(9)].map((_, i) => ({ id: 'p' + i, machineId: 'm' + i, type: 'preventive', status: 'completed', comp: '2026-01-01', actDur: 2 })), parts: [] };
const f = new Function('db', '__v', 'gLocFilter', 'localStorage', 'cloudPush', 'cloudReady', 'scheduleCloudSync', 'renderDashboard', 'renderAnalytics', 'renderMaint',
  src.slice(bas, son) + '\n' + pmc + '\nvardiyaAyar = __v;\nreturn { calcFleetKPIs, aralik: (a, b) => { _dashRange = { from: a, to: b }; _dashRangeActive = true; } };');
const K = f(db, { A: { bas: '08:00', saatGun: 10, gunHafta: 5 } }, 'A', { getItem: () => null, setItem: () => {} }, () => {}, false, () => {}, () => {}, () => {}, () => {});
K.aralik(new Date(2026, 0, 1), new Date(2026, 0, 31, 23, 59, 59));
const k = K.calcFleetKPIs('A');
const takvim = 27 * 24 + 10, beklenen = Math.round(takvim * (10 / 24) * (5 / 7));
assert.strictEqual(k.mttf, beklenen, `MTTF vardiya saati olmalı: ${k.mttf} ≠ ${beklenen} (takvim ${takvim})`);
assert(k.mttf < k.mtbf * 1.2, 'MTTF ile MTBF aynı birimde (vardiya) olmalı');
assert(k.availability < 100 && k.availability >= 99.9, `duruş varken kullanılabilirlik %100 görünmemeli: ${k.availability}`);
console.log('✔ MTTF', k.mttf, 'sa (takvim', takvim, ') · MTBF', k.mtbf, '· kullanılabilirlik', k.availability);
