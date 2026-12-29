// Independent reference: fixed CSV fixtures, no CSV packages, HTTP or browser needed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { lines, lots, report } = require('./supply.js');

function loadSample(name, fields, numeric) {
  // This fixture contains no quotes, commas within values, or field-level newlines.
  const raw = fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/^\uFEFF/, '');
  const [header, ...rows] = raw.trim().split(/\r?\n/);
  assert.equal(header, fields.join(','));
  return rows.map(line => {
    const values = line.split(',');
    assert.equal(values.length, fields.length);
    return Object.fromEntries(fields.map((key, i) => [
      key, numeric.includes(key) ? Number(values[i]) : values[i]
    ]));
  });
}

const orders = loadSample('lines.csv',
  ['id','site','sku','ordered','cancelled','placed','due'], ['ordered','cancelled']);
const input = loadSample('lots.csv', ['receipt','line','received','quantity'], ['quantity']);
assert.deepEqual(orders.map(Object.values), lines);
assert.deepEqual(input.map(Object.values), lots);
console.log('CSV / offline parity: 6 order lines, 7 receipt events');

// Deduplicate exact input rows without relying on report() or its receipt-id map.
const unique = input.filter((x, i) => input.findIndex(y =>
  x.receipt === y.receipt && x.line === y.line &&
  x.received === y.received && x.quantity === y.quantity) === i);
assert.equal(unique.length, 6);

let count = 0;
for (let i = 4; i <= 10; i++) {
  const cutoff = '2026-05-' + String(i).padStart(2, '0');
  for (const site of ['*','North','South']) {
    for (const sku of ['*','P','Q']) {
      const detail = report(cutoff, site, sku);
      const expected = orders.filter(x => x.placed <= cutoff && x.ordered > x.cancelled &&
        (site === '*' || x.site === site) && (sku === '*' || x.sku === sku));
      assert.deepEqual(detail.rows.map(x => x.id), expected.map(x => x.id));
      let hits = 0, eligible = 0, short = 0, over = 0;
      for (const order of expected) {
        const target = order.ordered - order.cancelled;
        const delivered = unique.filter(x => x.line === order.id && x.received <= cutoff)
          .sort((a,b) => a.received.localeCompare(b.received));
        // Find the first cumulative fulfilment date; a late top-up never moves it earlier.
        let received = 0, fullDate = null;
        for (const item of delivered) {
          received += item.quantity;
          if (!fullDate && received >= target) fullDate = item.received;
        }
        const due = order.due <= cutoff;
        const timely = due && fullDate !== null && fullDate <= order.due;
        const row = detail.rows.find(x => x.id === order.id);
        assert.deepEqual([row.required,row.got,row.mature,row.pass],
          [target,received,due,timely], [cutoff,site,sku,order.id].join('/'));
        if (due) {
          eligible++;
          if (timely) hits++;
          if (received < target) short += target - received;
        }
        if (received > target) over += received - target;
      }
      assert.deepEqual([detail.hit,detail.base,detail.otif,detail.overdue,detail.extra],
        [hits,eligible,eligible ? hits / eligible : null,short,over]);
      count++;
    }
  }
}
console.log('Cross-check: ' + count + ' daily / warehouse / category combinations passed');
const date = '2026-05-07';
const original = report(date);
assert.deepEqual(report(date, '*', '*', [...lots].reverse()), original);
assert.deepEqual(report(date, '*', '*', [...lots, lots[0]]), original);
const future = lots.concat([['s2','A1','2026-05-08',2]]);
assert.deepEqual(report(date, '*', '*', future), original);
assert.throws(() => report('2026-05-08', '*', '*', future), /Conflicting lot: s2/);
assert.throws(() => report(date, '*', '*', [['s7','ZZ',date,2]]), /Invalid receipt/);
assert.throws(() => report(date, '*', '*', [['s7','A1',date,-1]]), /Invalid receipt/);
console.log('Edge checks: order, duplicate, cutoff, conflict, unknown line, negative receipt passed');
