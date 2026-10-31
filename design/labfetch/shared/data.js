// Shared demo data for all LabFetch UI variants.
window.LF = (function () {
  const types = {
    plasmid:  { label: 'Plasmid',   short: 'PL' },
    cell:     { label: 'Cell line', short: 'CL' },
    antibody: { label: 'Antibody',  short: 'AB' },
    oligo:    { label: 'Oligo',     short: 'OL' },
    reagent:  { label: 'Reagent',   short: 'RG' },
    sample:   { label: 'Sample',    short: 'SM' },
  };
  const names = {
    plasmid: ['pUC19', 'pET28a-GFP', 'pcDNA3.1-mCh', 'pLKO.1-shp53', 'pX330-Cas9', 'pGEX-4T1', 'pMD2.G', 'psPAX2', 'pLenti-CMV', 'pBR322'],
    cell: ['HEK293T P12', 'HeLa P8', 'CHO-K1 P5', 'U2OS P20', 'MCF7 P9', 'Jurkat P4'],
    antibody: ['anti-GAPDH', 'anti-Actin', 'anti-HA', 'anti-FLAG M2', 'anti-p53'],
    oligo: ['F-1123 fwd', 'R-1124 rev', 'gRNA-07', 'qPCR-ACTB F', 'qPCR-ACTB R'],
    reagent: ['Tris-HCl 1M', 'DTT 1M', 'PMSF 100mM', 'BSA 10%'],
    sample: ['Mouse liv. 03', 'Serum S-114', 'Lysate L-22'],
  };
  const owners = ['NS', 'AK', 'MR', 'JL', 'TP'];
  // Deterministic pseudo-random so every variant shows the same box.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = 'ABCDEFGHI'.split('');
  const order = Object.keys(types);
  const slots = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const filled = rnd() < 0.68;
      const t = filled ? order[Math.floor(rnd() * (rnd() < 0.55 ? 2 : order.length))] : null;
      const list = t ? names[t] : null;
      slots.push({
        pos: rows[r] + (c + 1),
        row: r, col: c,
        type: t,
        name: t ? list[Math.floor(rnd() * list.length)] : null,
        owner: t ? owners[Math.floor(rnd() * owners.length)] : null,
        id: t ? 'LF-' + (4100 + r * 9 + c).toString(36).toUpperCase() : null,
        pending: t ? rnd() < 0.06 : false,
      });
    }
  }
  // Make the "selected" slot predictable.
  Object.assign(slots[22], { type: 'plasmid', name: 'pET28a-GFP', owner: 'NS', id: 'LF-3MK', pending: false });
  const selected = {
    ...slots[22],
    conc: '120 ng/µL', volume: '40 µL', made: '12 Mar 2026', madeFrom: 'pET28a (LF-2Q9)',
    aliquots: 3, notes: 'Midiprep, sequence verified (T7 fwd).',
    path: ['−80 °C Freezer 2', 'Rack B', 'Plasmids · Box 3'],
    history: [
      ['Moved from Box 1 · C2', 'NS', '2 days ago'],
      ['Split into 3 aliquots', 'NS', '12 Mar'],
      ['Created', 'NS', '12 Mar'],
    ],
  };
  const freezers = [
    { name: '−80 °C Freezer 1', kind: '−80', used: 0.82, boxes: 46, room: 'B214' },
    { name: '−80 °C Freezer 2', kind: '−80', used: 0.64, boxes: 38, room: 'B214' },
    { name: '−20 °C Freezer',   kind: '−20', used: 0.51, boxes: 22, room: 'B210' },
    { name: '4 °C Cold room',   kind: '4',   used: 0.33, boxes: 14, room: 'B201' },
    { name: 'LN₂ Dewar',        kind: 'LN2', used: 0.71, boxes: 60, room: 'B002' },
  ];
  const lowStock = [
    { name: 'Tris-HCl 1M', left: '1 bottle', at: 'Shelf 3' },
    { name: 'Pipette tips 200 µL', left: '2 racks', at: 'Drawer 4' },
    { name: 'anti-GAPDH', left: '15 µL', at: '−20 °C · Box 7' },
  ];
  const pending = [
    { code: '0042 8813', when: '10 min ago', who: 'AK' },
    { code: '0042 8814', when: '10 min ago', who: 'AK' },
    { code: 'FX-77120', when: 'Yesterday', who: 'MR' },
  ];
  const activity = [
    ['AK', 'took 1 × anti-HA', '−20 °C · Box 7', '5 min'],
    ['MR', 'added 12 oligos', 'Oligos · Box 2', '1 h'],
    ['NS', 'moved pET28a-GFP', 'Plasmids · Box 3', '2 d'],
    ['JL', 'used up DTT 1M', 'Shelf 2', '3 d'],
  ];
  const stats = { items: 4812, boxes: 180, pending: 3, low: 3 };
  const filled = slots.filter(s => s.type).length;
  return { types, slots, selected, freezers, lowStock, pending, activity, stats, rows, filled };
})();
// Decorative QR-style code (not scannable) as SVG rects in a 21×21 viewBox.
LF.qr = function (seed = 3, fill = 'currentColor') {
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const finder = (x, y) => {
    for (const [ox, oy] of [[0, 0], [14, 0], [0, 14]]) {
      const fx = x - ox, fy = y - oy;
      if (fx >= 0 && fx < 7 && fy >= 0 && fy < 7) {
        const ring = fx === 0 || fx === 6 || fy === 0 || fy === 6;
        const core = fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4;
        return ring || core ? 1 : 0;
      }
      if (fx >= -1 && fx <= 7 && fy >= -1 && fy <= 7) return 0;
    }
    return -1;
  };
  let o = '';
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const f = finder(x, y);
    if (f === 1 || (f === -1 && r() < 0.5)) o += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fill}"/>`;
  }
  return o;
};
