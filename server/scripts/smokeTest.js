import assert from 'node:assert/strict';
import '../src/config/env.js';
import app from '../src/app.js';

async function runTests(baseUrl) {
  console.log(`[SmokeTest] Menguji API di: ${baseUrl}`);

  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200, 'GET /api/health harus 200');
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, 'ok');
  console.log('✓ GET /api/health -> 200 OK');

  // 2. Public Dashboard
  const dashRes = await fetch(`${baseUrl}/public/dashboard`);
  assert.equal(dashRes.status, 200, 'GET /api/public/dashboard harus 200');
  const dashJson = await dashRes.json();
  assert.equal(dashJson.success, true);
  assert.ok(Array.isArray(dashJson.categorySummaries));
  assert.ok(dashJson.latestReports.length <= 4, 'Dashboard maksimal 4 laporan published');
  console.log('✓ GET /api/public/dashboard -> 200 OK');

  // 3. Public KPI & aturan n/a
  const kpiRes = await fetch(`${baseUrl}/public/kpi`);
  assert.equal(kpiRes.status, 200, 'GET /api/public/kpi harus 200');
  const kpiJson = await kpiRes.json();
  assert.equal(kpiJson.success, true);
  for (const ind of kpiJson.indicators) {
    for (const v of ind.values) {
      if (v.valueStatus === 'unavailable') {
        assert.equal(v.value, null, `Nilai unavailable pada ${ind.id} tidak boleh 0`);
      }
    }
  }
  console.log(`✓ GET /api/public/kpi -> 200 OK (${kpiJson.indicators.length} indikator, aturan n/a valid)`);

  // 4. Public SDGs
  const sdgRes = await fetch(`${baseUrl}/public/sdgs`);
  assert.equal(sdgRes.status, 200, 'GET /api/public/sdgs harus 200');
  const sdgJson = await sdgRes.json();
  assert.equal(sdgJson.items.length, 17, 'SDGs harus berjumlah 17');
  console.log('✓ GET /api/public/sdgs -> 200 OK (17 SDGs)');

  // 5. Public Reports (Draft tidak boleh bocor)
  const repRes = await fetch(`${baseUrl}/public/reports`);
  assert.equal(repRes.status, 200, 'GET /api/public/reports harus 200');
  const repJson = await repRes.json();
  for (const rep of repJson.items) {
    assert.equal(rep.status, 'published', 'Laporan draft tidak boleh tampil di endpoint publik');
  }
  console.log(`✓ GET /api/public/reports -> 200 OK (${repJson.items.length} laporan published)`);

  // 6. Public Programs & Impact
  const progRes = await fetch(`${baseUrl}/public/programs-impact`);
  assert.equal(progRes.status, 200, 'GET /api/public/programs-impact harus 200');
  console.log('✓ GET /api/public/programs-impact -> 200 OK');

  // 7. Proteksi Admin tanpa token -> 401
  const adminEndpoints = [
    '/admin/me',
    '/admin/kpi/overview',
    '/admin/sdgs',
    '/admin/reports',
    '/admin/programs-impact/overview',
    '/admin/audit-logs',
  ];

  for (const ep of adminEndpoints) {
    const res = await fetch(`${baseUrl}${ep}`);
    assert.equal(res.status, 401, `${ep} tanpa token wajib mengembalikan 401`);
  }
  console.log(`✓ Seluruh ${adminEndpoints.length} endpoint admin menolak akses tanpa token (401)`);
}

async function main() {
  const externalBase = process.env.SMOKE_API_URL;
  if (externalBase) {
    await runTests(externalBase.replace(/\/$/, ''));
    return;
  }

  const srv = app.listen(0);
  await new Promise((resolve) => srv.once('listening', resolve));
  const { port } = srv.address();

  try {
    await runTests(`http://127.0.0.1:${port}/api`);
    console.log('\n[SmokeTest] SEMUA PENGUJIAN LULUS.');
  } finally {
    srv.close();
  }
}

main().catch((err) => {
  console.error('\n[SmokeTest] GAGAL:', err.message);
  process.exit(1);
});
