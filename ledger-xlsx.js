/* KOSHA in-app XLSX: builds the same 7-sheet workbook as scripts/export-xlsx.cjs
   straight from the canonical in-memory ledger (window.KoshaSyncBridge.getRecords()),
   so dashboard numbers and the Excel export never drift. No npm packages, no API.
   Browser requirements: CompressionStream('deflate-raw'), Blob, Uint8Array. */
(function (root) {
  'use strict';
  var Tax = root.TaxRules;
  var Report = root.KoshaAtoReport;
  if (!Tax || !Report) return; // host page did not load the engine / report module.

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c];
    });
  }
  function dollars(n) { var v = Number(n); return Math.round((isFinite(v) ? v : 0) * 100) / 100; }
  function column(n) { var out = ''; while (n > 0) { out = String.fromCharCode(65 + (n - 1) % 26) + out; n = Math.floor((n - 1) / 26); } return out; }

  function tabRowsFor(records, year, packet, chosen) {
    var select = function (k) { return chosen.filter(function (x) { return x.kind === k; }); };
    var rate = Tax.RATES[year];
    return [
      ['Dashboard', [
        ['KOSHA | AUSTRALIAN TAX TRACKER', '', 'FY ' + year],
        ['All distance travelled (km)', packet.summary.totalDistanceKm],
        ['Distance x ATO cents/km (reference ONLY)', packet.summary.referenceValue],
        ['Eligible reviewed car deduction candidates', packet.summary.carDeduction],
        ['Fuel paid (budget, not extra claim)', packet.summary.fuelSpend],
        ['Gross income', packet.summary.income],
        ['PAYG withheld (recorded)', packet.summary.withheld],
        ['Other work expense candidates', packet.summary.otherDeduction],
        ['Reviewed WFH fixed-rate candidates', packet.summary.wfhDeduction],
        ['ALL candidate deductions (NOT an ATO approval)', packet.summary.deductions],
        ['Standard deduction cap s 25-130 (blank = not available this FY)', packet.standardDeduction.cap == null ? '' : packet.standardDeduction.cap],
        ['Assessable labour income for the cap s 25-130(4)', packet.standardDeduction.labourIncome],
        ['Standard deduction remaining above itemised claim', packet.standardDeduction.standard],
        ['Premiums / membership stacking on top s 25-130(3)', packet.standardDeduction.carveOuts],
        ['TOTAL claimable work deduction (better basis)', packet.standardDeduction.claimableTotal],
        ['Claim basis these figures favour', packet.standardDeduction.betterMethod],
        ['Written evidence required for every claim (ss 900-35 to 900-45 repealed)', packet.substantiation.writtenEvidenceRequired ? 'YES' : 'Not enforced this FY'],
        ['Claimed expenses with NO evidence reference', packet.substantiation.unevidenced.length],
        ['Value of claims with no evidence reference', packet.substantiation.unevidencedTotal],
        ['Date missing / provisional rows', packet.summary.pendingDateCount],
        ['ATO car rate (AUD/km)', rate.car],
        ['Maximum cents/km kilometres per car', rate.capKm],
        ['WFH fixed rate AUD/hour (blank = NOT VERIFIED)', rate.wfh == null ? '' : rate.wfh],
        ['Source / caveat', 'Finance records only; verify tax eligibility and route dates.']
      ]],
      ['Journeys', [
        ['ID', 'Date', 'From', 'To', 'Total km', 'ATO rate', 'Reference value', 'Eligible reviewed km', 'Reviewed?', 'Distance status', 'From type', 'To type', 'Direct?', 'Vehicle', 'Purpose', 'Employer', 'Evidence', 'Tax status', 'Provisional FY']
      ].concat(select('trip').map(function (x) {
        var auditRow = (packet.summary.audit || []).find(function (a) { return a.id === x.id; });
        return [x.id, x.date || '', x.from || '', x.to || '', dollars(x.km), rate.car,
          dollars(x.km) * rate.car, (auditRow && auditRow.claimableKm) || 0,
          x.reviewed ? 'Yes' : 'No', x.distanceStatus || '', x.fromType || '', x.toType || '',
          x.direct ? 'Yes' : 'No', x.vehicle || '', x.purpose || '', x.employer || '', x.evidence || '',
          Tax.eligibleTrip(x).status, x.provisionalTaxYear || ''];
      }))],
      ['Expenses', [
        ['ID', 'Date', 'Category', 'Description', 'Amount paid', 'Reimbursed', 'Work use %', 'Eligibility reviewed?', 'Accountant amount', 'Employer', 'Evidence', 'ATO rule status', 'Provisional FY']
      ].concat(select('expense').map(function (x) {
        return [x.id, x.date || '', x.category || '', x.description || '', dollars(x.amount), dollars(x.reimbursed),
          x.workPct == null ? '' : x.workPct, x.reviewed ? 'Yes' : 'No',
          x.approvedAmount == null ? '' : x.approvedAmount, x.employer || '', x.evidence || '',
          Tax.eligibleExpense(x).status, x.provisionalTaxYear || ''];
      }))],
      ['Income', [
        ['ID', 'Date', 'Employer', 'Description', 'Gross income', 'PAYG withheld', 'Evidence', 'Provisional FY']
      ].concat(select('income').map(function (x) {
        return [x.id, x.date || '', x.employer || '', x.description || '', dollars(x.amount), dollars(x.withheld), x.evidence || '', x.provisionalTaxYear || ''];
      }))],
      ['WorkingFromHome', [
        ['ID', 'Date', 'Hours', 'Method', 'Rate AUD/hour', 'Reviewed?', 'Candidate AUD', 'Evidence', 'Employer']
      ].concat(select('wfh').map(function (x) {
        var candidate = x.reviewed && Tax.taxYear(x.date) === year && rate.wfh !== null
          ? dollars(x.hours * rate.wfh) : 0;
        return [x.id, x.date || '', dollars(x.hours), x.method || '', rate.wfh == null ? '' : rate.wfh,
          x.reviewed ? 'Yes' : 'No', candidate, x.evidence || '', x.employer || ''];
      }))],
      ['ReviewQueue', [
        ['ID', 'Kind', 'ATO status', 'Reason / action', 'ATO source']
      ].concat(packet.records.map(function (x) {
        return [x.id, x.kind, x.status, (x.reasons || []).join(' | '), x.ATO || ''];
      }))],
      ['ATO_Rates_Sources', [
        ['Rate/rule', 'Value', 'Effective FY', 'Official ATO URL / notes'],
        ['Cents/km', Tax.RATES['2025-26'].car, '2025-26', Tax.SOURCES.car2526],
        ['Cents/km', Tax.RATES['2026-27'].car, '2026-27', Tax.SOURCES.car2627],
        ['Per-car cap', 5000, 'Both', Tax.SOURCES.car2627],
        ['WFH fixed rate', 0.70, '2025-26', Tax.SOURCES.wfh],
        ['WFH fixed rate', 'NOT VERIFIED', '2026-27', Tax.SOURCES.wfh],
        ['Travel classification', 'Direct job-to-job / home commuting', 'Both', Tax.SOURCES.travel],
        ['Ordinary meals', 'Generally private', 'Both', Tax.SOURCES.meals],
        ['Expense evidence', 'Work nexus + no reimbursement + record', 'Both', Tax.SOURCES.general],
        ['Standard work-expense deduction', Tax.RATES['2025-26'].standardWorkDeduction == null ? 'NOT AVAILABLE' : Tax.RATES['2025-26'].standardWorkDeduction, '2025-26', Tax.SOURCES.standardDeduction],
        ['Standard work-expense deduction', Tax.RATES['2026-27'].standardWorkDeduction, '2026-27 onward', Tax.SOURCES.standardDeduction],
        ['Substantiation exceptions $300 / $150 (ss 900-35 to 900-45)', 'REPEALED from 2026-27', '2026-27 onward', Tax.SOURCES.standardDeduction],
        ['Small-expense rule $10 / $200 (s 900-125)', 'NOT REPEALED by this Act; not applied by KOSHA', '2026-27 onward', Tax.SOURCES.standardDeduction],
        ['Written evidence exceptions ss 900-35 to 900-45', Tax.RATES['2025-26'].evidenceExceptions === false ? 'REPEALED' : 'IN FORCE, THRESHOLDS UNVERIFIED', '2025-26', Tax.SOURCES.standardDeduction],
        ['Written evidence exceptions ss 900-35 to 900-45', Tax.RATES['2026-27'].evidenceExceptions === false ? 'REPEALED' : 'IN FORCE, THRESHOLDS UNVERIFIED', '2026-27 onward', Tax.SOURCES.standardDeduction]
      ]]
    ];
  }

  function cell(x, y, value, style) {
    if (value === '' || value === null || value === undefined) return '';
    var ref = column(x) + y;
    var s = style ? ' s="' + style + '"' : '';
    if (typeof value === 'number' && isFinite(value)) return '<c r="' + ref + '"' + s + '><v>' + value + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr"' + s + '><is><t xml:space="preserve">' + esc(value).slice(0, 32760) + '</t></is></c>';
  }
  function sheetXml(name, rows) {
    var isHeader = name !== 'Dashboard';
    var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    var widths = [];
    for (var i = 0; i < cols; i++) {
      var w;
      if (i === 0) w = 26;
      else if (name === 'Journeys' && (i === 2 || i === 3 || i === 14 || i === 16)) w = 33;
      else if (name === 'ReviewQueue' && i === 3) w = 85;
      else if (name === 'ATO_Rates_Sources' && i === 3) w = 78;
      else w = Math.min(44, i > 7 ? 24 : 26);
      widths.push(w);
    }
    var lines = rows.map(function (row, idx) {
      var cells = row.map(function (value, c) {
        var style = idx === 0 ? 1 : ((typeof value === 'number' && !Number.isInteger(value)) ? 2 : 0);
        return cell(c + 1, idx + 1, value, style);
      }).join('');
      return '<row r="' + (idx + 1) + '"' + (idx === 0 ? ' ht="30" customHeight="1"' : '') + '>' + cells + '</row>';
    }).join('');
    var ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="' + ns + '"><sheetViews><sheetView workbookViewId="0">' +
      (isHeader ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '') +
      '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="17"/><cols>' +
      widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') +
      '</cols><sheetData>' + lines + '</sheetData></worksheet>';
  }

  // CRC32 (same table as the Node script, pure JS).
  var CRC = (function () { var t = []; for (var i = 0; i < 256; i++) { var c = i; for (var j = 0; j < 8; j++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t.push(c >>> 0); } return t; })();
  function crc32(buf) { var c = 0xffffffff; for (var i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

  async function deflateRaw(bytes) {
    if (typeof CompressionStream !== 'function') throw new Error('This browser lacks CompressionStream; XLSX export unavailable.');
    var cs = new CompressionStream('deflate-raw');
    var writer = cs.writable.getWriter();
    writer.write(bytes); writer.close();
    var chunks = []; var reader = cs.readable.getReader();
    while (true) { var r = await reader.read(); if (r.done) break; chunks.push(r.value); }
    var total = chunks.reduce(function (n, c) { return n + c.length; }, 0);
    var out = new Uint8Array(total); var o = 0;
    for (var i = 0; i < chunks.length; i++) { out.set(chunks[i], o); o += chunks[i].length; }
    return out;
  }

  // Minimal ZIP (DEFLATE + CRC32, no streaming, local + central dir + EOCD). Uint8Array-only.
  function u16(v) { var b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v, true); return b; }
  function u32(v) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v, true); return b; }
  function concat(parts) {
    var total = parts.reduce(function (n, p) { return n + p.length; }, 0);
    var out = new Uint8Array(total); var o = 0;
    for (var i = 0; i < parts.length; i++) { out.set(parts[i], o); o += parts[i].length; }
    return out;
  }
  async function zip(files) {
    var enc = new TextEncoder();
    var local = [], central = []; var offset = 0;
    for (var i = 0; i < files.length; i++) {
      var name = enc.encode(files[i][0]);
      var data = enc.encode(files[i][1]);
      var compressed = await deflateRaw(data);
      var crc = crc32(data);
      // Local file header: 0x04034b50, version 20, flag 0, method 8 (deflate), stamp 0.
      var h = concat([u32(0x04034b50), u16(20), u16(0), u16(8), u32(0), u32(crc), u32(compressed.length), u32(data.length), u16(name.length), u16(0), name]);
      local.push(h, compressed);
      // Central dir: 0x02014b50, ver-made 20, ver-need 20, flag 0, method 8.
      var c = concat([u32(0x02014b50), u16(20), u16(20), u16(0), u16(8), u32(0), u32(crc), u32(compressed.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name]);
      central.push(c);
      offset += h.length + compressed.length;
    }
    var body = concat(local), directory = concat(central);
    var eocd = concat([u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(directory.length), u32(body.length), u16(0)]);
    return concat([body, directory, eocd]);
  }

  async function build(records, year) {
    if (!Tax.RATES[year]) throw new Error('Unsupported tax year');
    if (!Array.isArray(records) || records.length > 10000) throw new Error('Invalid ledger / maximum 10,000 records');
    var packet = Report.build(records, year);
    var chosen = records.filter(function (x) {
      return Tax.taxYear(x.date) === year || (!x.date && x.provisionalTaxYear === year);
    });
    var tabRows = tabRowsFor(records, year, packet, chosen);
    var ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    var workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="' + ns + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      tabRows.map(function (t, i) { return '<sheet name="' + esc(t[0]) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') +
      '</sheets><calcPr fullCalcOnLoad="1"/></workbook>';
    var types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      tabRows.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') +
      '</Types>';
    var rel = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    var xlrels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      tabRows.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (tabRows.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="' + ns + '"><numFmts count="1"><numFmt numFmtId="165" formatCode="&quot;$&quot;#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF123D32"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var files = [
      ['[Content_Types].xml', types], ['_rels/.rels', rel],
      ['xl/workbook.xml', workbook], ['xl/_rels/workbook.xml.rels', xlrels], ['xl/styles.xml', styles]
    ].concat(tabRows.map(function (t, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(t[0], t[1])]; }));
    var bytes = await zip(files);
    return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  root.KoshaXlsx = Object.freeze({ build: build });
})(typeof window !== 'undefined' ? window : globalThis);
