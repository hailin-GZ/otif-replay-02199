// Dates are ISO calendar dates in the same warehouse time zone.
// The small input tables are embedded for file:// use. verify.cjs compares both CSVs.
const Supply = (() => {
  'use strict';

  // id, site, sku, ordered, cancelled, placed, due
  const lines = [
    ['A1', 'North', 'P', 10, 2, '2026-05-05', '2026-05-07'],
    ['A2', 'North', 'Q',  6, 0, '2026-05-04', '2026-05-07'],
    ['B1', 'South', 'P', 11, 1, '2026-05-04', '2026-05-05'],
    ['B2', 'South', 'Q',  7, 0, '2026-05-08', '2026-05-09'],
    ['C1', 'North', 'Q',  9, 9, '2026-05-02', '2026-05-06'],
    ['D1', 'North', 'P',  5, 0, '2026-05-05', '2026-05-10']
  ];

  // receipt id, order line id, received, quantity
  const lots = [
    ['s1', 'A1', '2026-05-06', 3],
    ['s2', 'A1', '2026-05-07', 5],
    ['s2', 'A1', '2026-05-07', 5],
    ['s3', 'A2', '2026-05-06', 5],
    ['s4', 'B1', '2026-05-06', 10],
    ['s5', 'B2', '2026-05-09', 8],
    ['s6', 'A2', '2026-05-08', 1]
  ];

  function readLedger(ledger, asOf) {
    const seen = new Map();
    const byLine = new Map();
    for (const entry of ledger) {
      const [key, id, day, units] = entry;
      if (day > asOf) continue;
      if (seen.has(key)) {
        if (JSON.stringify(seen.get(key)) !== JSON.stringify(entry)) {
          throw Error('Conflicting lot: ' + key);
        }
        continue;
      }
      if (!lines.some(r => r[0] === id) || !Number.isInteger(units) || units < 0) {
        throw Error('Invalid receipt');
      }
      seen.set(key, entry);
      if (!byLine.has(id)) byLine.set(id, []);
      byLine.get(id).push(entry);
    }
    return byLine;
  }

  function report(asOf, site = '*', sku = '*', ledger = lots) {
    const byLine = readLedger(ledger, asOf);
    const rows = [];
    for (const [id, warehouse, item, order, cancel, placed, due] of lines) {
      if (placed > asOf || order === cancel) continue;
      if (site !== '*' && site !== warehouse) continue;
      if (sku !== '*' && sku !== item) continue;

      const required = order - cancel;
      const received = byLine.get(id) || [];
      const units = limit => received.reduce((sum, r) => sum + (r[2] <= limit ? r[3] : 0), 0);
      // Only the first quantity can improve as a late receipt is added.
      const got = units(asOf);
      const onDay = units(due);
      const mature = due <= asOf;
      rows.push({
        id, warehouse, item, required, due, onDay, got, mature,
        pass: mature && onDay >= required,
        short: Math.max(required - got, 0),
        extra: Math.max(got - required, 0)
      });
    }
    const base = rows.filter(row => row.mature);
    const hit = base.filter(row => row.pass).length;
    return {
      rows, hit, base: base.length,
      otif: base.length ? hit / base.length : null,
      overdue: base.reduce((sum, row) => sum + row.short, 0),
      extra: rows.reduce((sum, row) => sum + row.extra, 0)
    };
  }
  return { lines, lots, report };
})();
if (typeof module !== 'undefined') module.exports = Supply;
