import ExcelJS from 'exceljs';
import { sortMonthsChronologically } from './monthUtils.js';
import { formatResidentDisplayName } from './residentUtils.js';

// Helper styles
const fontSegoe = (size = 11, bold = false, color = '000000') => ({
  name: 'Segoe UI',
  size,
  bold,
  color: { argb: color }
});

const fillSolid = (argb) => ({
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb }
});

const thinBorder = {
  top: { style: 'thin', color: { argb: 'FFD0D5DD' } },
  bottom: { style: 'thin', color: { argb: 'FFD0D5DD' } },
  left: { style: 'thin', color: { argb: 'FFD0D5DD' } },
  right: { style: 'thin', color: { argb: 'FFD0D5DD' } }
};

const alignCenter = { vertical: 'middle', horizontal: 'center' };
const alignRight = { vertical: 'middle', horizontal: 'right' };

// Convert 1-based column index to Excel column letter (1 -> A, 8 -> H, 22 -> V)
const colLetter = (colNum) => {
  let s = '';
  let n = colNum;
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

/**
 * Formats a single monthly sheet with exact colors, zebra styling, formulas,
 * and a clean 7-row (top & bottom) and 7-column (left & right) margin gap.
 */
export function populateMonthlyWorksheet(ws, monthKey, monthData, buildingName = 'AL MUSTAFA HEIGHTS 5-E-18/19') {
  if (!monthData) return;

  const ROW_GAP = 7; // 7 blank rows at top & bottom
  const COL_GAP = 7; // 7 blank columns at left & right

  const R = (baseRow) => baseRow + ROW_GAP;
  const C = (baseCol) => baseCol + COL_GAP;
  const ref = (baseCol, baseRow) => `${colLetter(C(baseCol))}${R(baseRow)}`;

  const flats = monthData.flats || [];
  const expenses = monthData.expenses || [];
  const maxRows = Math.max(20, flats.length);
  const totalBaseRow = 4 + maxRows; // 24 when maxRows === 20
  const endContentBaseRow = totalBaseRow + 9; // 33 when maxRows === 20
  const lastPrintRow = R(endContentBaseRow) + ROW_GAP;
  const lastPrintCol = C(8) + COL_GAP; // 22 -> V

  // Page setup: Portrait A4, 1-page fit including 7-row / 7-col margin framing
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: 'portrait',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 1,
    printArea: `A1:${colLetter(lastPrintCol)}${lastPrintRow}`,
    horizontalCentered: true,
    verticalCentered: true,
    margins: {
      left: 0.25,
      right: 0.25,
      top: 0.35,
      bottom: 0.35,
      header: 0.15,
      footer: 0.15
    }
  };

  ws.views = [{ showGridLines: true, rightToLeft: false }];

  // Column definitions: 7 blank gap cols (A..G), 8 formatted cols (H..O), 7 blank gap cols (P..V)
  const contentWidths = [17, 16.5, 22, 15, 14, 19, 13.5, 12];
  const colsConfig = [];
  for (let i = 1; i <= COL_GAP; i++) {
    colsConfig.push({ key: colLetter(i), width: 4.5 });
  }
  contentWidths.forEach((w, idx) => {
    colsConfig.push({ key: colLetter(C(idx + 1)), width: w });
  });
  for (let i = 1; i <= COL_GAP; i++) {
    colsConfig.push({ key: colLetter(C(8) + i), width: 4.5 });
  }
  ws.columns = colsConfig;

  // Top gap rows (Rows 1..7)
  for (let r = 1; r <= ROW_GAP; r++) {
    ws.getRow(r).height = 16;
  }

  // Row 8 (Base 1): Main Building Title Banner (Merged H8:O8) - Height 36
  ws.mergeCells(R(1), C(1), R(1), C(8));
  const titleCell = ws.getCell(R(1), C(1));
  titleCell.value = buildingName;
  titleCell.font = fontSegoe(15, true, 'FFFFFFFF');
  titleCell.alignment = alignCenter;

  const row1 = ws.getRow(R(1));
  row1.height = 36;
  for (let c = 1; c <= 8; c++) {
    row1.getCell(C(c)).fill = fillSolid('FF1B365D');
    row1.getCell(C(c)).border = thinBorder;
  }

  // Row 9 (Base 2): Badge Row (Year, Month, Date) - Height 25
  const row2 = ws.getRow(R(2));
  row2.height = 25;

  row2.getCell(C(1)).value = monthData.year || 2026;
  row2.getCell(C(1)).font = fontSegoe(11, true, 'FF000000');
  row2.getCell(C(1)).fill = fillSolid('FFF2F4F8');
  row2.getCell(C(1)).alignment = alignCenter;
  row2.getCell(C(1)).border = thinBorder;

  row2.getCell(C(2)).value = 'سال';
  row2.getCell(C(2)).font = fontSegoe(11, true, 'FF1F4E79');
  row2.getCell(C(2)).fill = fillSolid('FFD9E1F2');
  row2.getCell(C(2)).alignment = alignCenter;
  row2.getCell(C(2)).border = thinBorder;

  row2.getCell(C(3)).value = '';
  row2.getCell(C(3)).fill = fillSolid('FFFFFFFF');
  row2.getCell(C(3)).border = thinBorder;

  row2.getCell(C(4)).value = String(monthKey || '').toUpperCase();
  row2.getCell(C(4)).font = fontSegoe(11, true, 'FF000000');
  row2.getCell(C(4)).fill = fillSolid('FFF2F4F8');
  row2.getCell(C(4)).alignment = alignCenter;
  row2.getCell(C(4)).border = thinBorder;

  row2.getCell(C(5)).value = 'مہینہ';
  row2.getCell(C(5)).font = fontSegoe(11, true, 'FF1F4E79');
  row2.getCell(C(5)).fill = fillSolid('FFD9E1F2');
  row2.getCell(C(5)).alignment = alignCenter;
  row2.getCell(C(5)).border = thinBorder;

  row2.getCell(C(6)).value = '';
  row2.getCell(C(6)).fill = fillSolid('FFFFFFFF');
  row2.getCell(C(6)).border = thinBorder;

  const displayDate = monthData.dateStr || '28-Oct-2026';
  row2.getCell(C(7)).value = displayDate;
  row2.getCell(C(7)).font = fontSegoe(11, true, 'FF000000');
  row2.getCell(C(7)).fill = fillSolid('FFF2F4F8');
  row2.getCell(C(7)).alignment = alignCenter;
  row2.getCell(C(7)).border = thinBorder;

  row2.getCell(C(8)).value = 'تاریخ';
  row2.getCell(C(8)).font = fontSegoe(11, true, 'FF1F4E79');
  row2.getCell(C(8)).fill = fillSolid('FFD9E1F2');
  row2.getCell(C(8)).alignment = alignCenter;
  row2.getCell(C(8)).border = thinBorder;

  // Row 10 (Base 3): Table Column Headers - Height 28
  const row3 = ws.getRow(R(3));
  row3.height = 28;
  const headers = [
    { col: 1, text: 'تفصیلات' },
    { col: 2, text: 'اخراجات کی رقم' },
    { col: 3, text: 'اخراجات کی تفصیل' },
    { col: 4, text: 'مینٹیننس' },
    { col: 5, text: 'بقایا رقم' },
    { col: 6, text: 'نام' },
    { col: 7, text: 'فلیٹ نمبر' },
    { col: 8, text: 'سیریل نمبر' }
  ];

  headers.forEach(h => {
    const cell = row3.getCell(C(h.col));
    cell.value = h.text;
    cell.font = fontSegoe(11, true, 'FFFFFFFF');
    cell.fill = fillSolid('FF203764');
    cell.alignment = alignCenter;
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF1B365D' } },
      bottom: { style: 'medium', color: { argb: 'FF1B365D' } },
      left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
      right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
    };
  });

  const totalMaint = flats.reduce((acc, f) => acc + (f && f.status !== 'closed' ? (Number(f.paid) || 0) : 0), 0);
  const totalArrears = flats.reduce((acc, f) => acc + (f && (f.status === 'arrears' || (f.status !== 'closed' && Number(f.arrears) > 0)) ? (Number(f.arrears) || 0) : 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  const prevSavings = Number(monthData.prevSavings) || 0;
  const closingSavings = totalMaint + prevSavings - totalExpenses;

  // Data Rows (Base 4 to 3 + maxRows)
  for (let i = 0; i < maxRows; i++) {
    const baseRow = 4 + i;
    const row = ws.getRow(R(baseRow));
    row.height = 23;

    const isEven = i % 2 === 0;
    const baseZebraFill = isEven ? 'FFF9FAFB' : 'FFFFFFFF';

    const flatItem = flats[i] || null;
    const expItem = expenses[i] || null;

    // Col 8: Serial No
    const cellH = row.getCell(C(8));
    cellH.value = flatItem ? flatItem.sno : (i + 1);
    cellH.font = fontSegoe(10.5, false, 'FF000000');
    cellH.alignment = alignCenter;
    cellH.fill = fillSolid(baseZebraFill);
    cellH.border = thinBorder;

    // Col 7: Flat Number
    const cellG = row.getCell(C(7));
    cellG.value = flatItem ? flatItem.flat : '';
    cellG.font = fontSegoe(11, true, 'FF000000');
    cellG.alignment = alignCenter;
    cellG.fill = fillSolid(baseZebraFill);
    cellG.border = thinBorder;

    // Col 6: Resident Name
    const cellF = row.getCell(C(6));
    cellF.value = flatItem ? formatResidentDisplayName(flatItem) : '';
    cellF.font = fontSegoe(11, true, 'FF1F385C');
    cellF.alignment = alignRight;
    cellF.fill = fillSolid(baseZebraFill);
    cellF.border = thinBorder;

    // Col 4: Maintenance Paid
    const cellD = row.getCell(C(4));
    if (flatItem && flatItem.status === 'closed') {
      cellD.value = 'گھر بند ہے';
      cellD.font = fontSegoe(11, true, 'FFB25900');
      cellD.alignment = alignCenter;
    } else {
      const paidNum = flatItem ? (Number(flatItem.paid) || 0) : 0;
      cellD.value = paidNum;
      cellD.numFmt = '#,##0';
      cellD.font = fontSegoe(11, true, 'FF1E4D2B');
      cellD.alignment = alignCenter;
    }
    cellD.fill = fillSolid(baseZebraFill);
    cellD.border = thinBorder;

    // Col 5: Arrears / Baqaya
    const cellE = row.getCell(C(5));
    const arrearsNum = flatItem && flatItem.status !== 'closed' ? (Number(flatItem.arrears) || 0) : 0;
    if (arrearsNum > 0) {
      cellE.value = arrearsNum;
      cellE.numFmt = '#,##0';
      cellE.font = fontSegoe(11, true, 'FFC00000');
      cellE.fill = fillSolid('FFFFF2F2');
    } else {
      cellE.value = null;
      cellE.fill = fillSolid(baseZebraFill);
    }
    cellE.alignment = alignCenter;
    cellE.border = thinBorder;

    // Left Side: Expenses & Summary Rows (Cols 1, 2, 3)
    const cellA = row.getCell(C(1));
    const cellB = row.getCell(C(2));
    const cellC = row.getCell(C(3));

    cellA.border = thinBorder;
    cellB.border = thinBorder;
    cellC.border = thinBorder;

    if (i === 15) {
      // Base Row 19: کل اخراجات
      cellC.value = 'کل اخراجات';
      cellC.font = fontSegoe(11, true, 'FF922B21');
      cellC.fill = fillSolid('FFFCE4D6');
      cellC.alignment = alignCenter;

      cellB.value = { formula: `SUM(${ref(2, 4)}:${ref(2, 18)})`, result: totalExpenses };
      cellB.numFmt = '#,##0';
      cellB.font = fontSegoe(11, true, 'FF922B21');
      cellB.fill = fillSolid('FFFCE4D6');
      cellB.alignment = alignCenter;

      cellA.value = null;
      cellA.fill = fillSolid('FFFFFFFF');
    } else if (i === 17) {
      // Base Row 21: پچھلی بچت
      cellC.value = 'پچھلی بچت';
      cellC.font = fontSegoe(11, true, 'FF1B4F72');
      cellC.fill = fillSolid('FFEDF2F8');
      cellC.alignment = alignCenter;

      cellB.value = prevSavings;
      cellB.numFmt = '#,##0';
      cellB.font = fontSegoe(11, true, 'FF1B4F72');
      cellB.fill = fillSolid('FFEDF2F8');
      cellB.alignment = alignCenter;

      cellA.value = null;
      cellA.fill = fillSolid('FFFFFFFF');
    } else if (i === 18) {
      // Base Row 22: کل بچت
      cellC.value = 'کل بچت';
      cellC.font = fontSegoe(11, true, 'FF145A32');
      cellC.fill = fillSolid('FFD4EFDF');
      cellC.alignment = alignCenter;

      cellB.value = { formula: `${ref(4, totalBaseRow)}+${ref(2, 21)}-${ref(2, 19)}`, result: closingSavings };
      cellB.numFmt = '#,##0';
      cellB.font = fontSegoe(11, true, 'FF145A32');
      cellB.fill = fillSolid('FFD4EFDF');
      cellB.alignment = alignCenter;

      cellA.value = null;
      cellA.fill = fillSolid('FFFFFFFF');
    } else {
      const noteVal = (flatItem && (flatItem.adjustmentNote || flatItem.notes)) || (expItem ? expItem.details : null);
      if (noteVal) {
        cellA.value = noteVal;
        cellA.font = fontSegoe(9.5, false, 'FF444444');
        cellA.alignment = alignRight;
      } else {
        cellA.value = null;
      }

      if (expItem) {
        cellB.value = Number(expItem.amount) || null;
        if (cellB.value !== null) cellB.numFmt = '#,##0';
        cellB.font = fontSegoe(11, true, 'FF000000');
        cellB.alignment = alignCenter;

        cellC.value = expItem.desc || null;
        cellC.font = fontSegoe(11, true, 'FF1F385C');
        cellC.alignment = alignRight;
      } else {
        cellB.value = null;
        cellC.value = null;
      }

      cellA.fill = fillSolid(baseZebraFill);
      cellB.fill = fillSolid(baseZebraFill);
      cellC.fill = fillSolid(baseZebraFill);
    }
  }

  // Total Reconciliation Summary Row (Base 24) - Height 32
  const rowTotal = ws.getRow(R(totalBaseRow));
  rowTotal.height = 32;

  const totalBorder = {
    top: { style: 'thin', color: { argb: 'FF1F4E79' } },
    bottom: { style: 'double', color: { argb: 'FF1F4E79' } },
    left: { style: 'thin', color: { argb: 'FFD0D5DD' } },
    right: { style: 'thin', color: { argb: 'FFD0D5DD' } }
  };

  ws.mergeCells(R(totalBaseRow), C(6), R(totalBaseRow), C(8));
  const labelCell = rowTotal.getCell(C(6));
  labelCell.value = 'کُل میزان (Total Reconciled)';
  labelCell.font = fontSegoe(11.5, true, 'FF1F4E79');
  labelCell.alignment = alignCenter;

  for (let c = 1; c <= 8; c++) {
    const cell = rowTotal.getCell(C(c));
    cell.fill = fillSolid('FFD9E1F2');
    cell.border = totalBorder;
  }

  const cellMaintTotal = rowTotal.getCell(C(4));
  cellMaintTotal.value = { formula: `SUM(${ref(4, 4)}:${ref(4, 3 + maxRows)})`, result: totalMaint };
  cellMaintTotal.numFmt = '#,##0';
  cellMaintTotal.font = fontSegoe(12, true, 'FF1E4D2B');
  cellMaintTotal.alignment = alignCenter;

  const cellArrearsTotal = rowTotal.getCell(C(5));
  cellArrearsTotal.value = { formula: `SUM(${ref(5, 4)}:${ref(5, 3 + maxRows)})`, result: totalArrears };
  cellArrearsTotal.numFmt = '#,##0';
  cellArrearsTotal.font = fontSegoe(12, true, 'FFC00000');
  cellArrearsTotal.alignment = alignCenter;

  // Spacer (Base 25)
  ws.getRow(R(totalBaseRow + 1)).height = 8;

  // Executive Summary Ribbon (Base 26)
  const ribbonBaseRow = totalBaseRow + 2;
  ws.mergeCells(R(ribbonBaseRow), C(1), R(ribbonBaseRow), C(8));
  const ribbonCell = ws.getCell(R(ribbonBaseRow), C(1));
  ribbonCell.value = '📊 ایگزیکٹو سمری و تجزیاتی کارڈز (Executive Summary & KPI Dashboard)';
  ribbonCell.font = fontSegoe(11, true, 'FFFFFFFF');
  ribbonCell.alignment = alignCenter;
  for (let c = 1; c <= 8; c++) {
    const cell = ws.getRow(R(ribbonBaseRow)).getCell(C(c));
    cell.fill = fillSolid('FF1B365D');
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF1F4E79' } },
      bottom: { style: 'medium', color: { argb: 'FF1F4E79' } },
      left: { style: c === 1 ? 'medium' : 'thin', color: { argb: 'FF1F4E79' } },
      right: { style: c === 8 ? 'medium' : 'thin', color: { argb: 'FF1F4E79' } }
    };
  }

  const kpiStartBase = totalBaseRow + 3;
  ws.getRow(R(kpiStartBase)).height = 18;
  ws.getRow(R(kpiStartBase + 1)).height = 24;
  ws.getRow(R(kpiStartBase + 2)).height = 16;

  // KPI Subtext calculations
  const activeFlats = flats.filter(f => f && f.status !== 'closed');
  const paidFlats = activeFlats.filter(f => (Number(f.paid) || 0) > 0 && (!f.arrears || Number(f.arrears) === 0));
  const arrearsFlats = activeFlats.filter(f => Number(f.arrears) > 0);
  const closedFlats = flats.filter(f => f && f.status === 'closed');
  const activeExpenses = expenses.filter(e => Number(e.amount) > 0);

  const collectedPct = activeFlats.length > 0 ? Math.round((paidFlats.length / activeFlats.length) * 100) : 0;
  const subtextCollected = `${collectedPct}% وصولی (${paidFlats.length}/${activeFlats.length} فلیٹس)`;
  const subtextArrears = `${arrearsFlats.length} فلیٹس کی طرف بقایا`;
  const subtextExpenses = `${activeExpenses.length} مدات میں خرچ`;
  const subtextClosing = 'پچھلی بچت شامل کر کے';

  const styleCard = (startCol, endCol, fillHex, borderHex, label, formulaStr, resultVal, subtext, textHex, subHex) => {
    for (let r = kpiStartBase; r <= kpiStartBase + 2; r++) {
      ws.mergeCells(R(r), C(startCol), R(r), C(endCol));
      for (let c = startCol; c <= endCol; c++) {
        const cell = ws.getRow(R(r)).getCell(C(c));
        cell.fill = fillSolid(fillHex);
        cell.border = {
          top: { style: r === kpiStartBase ? 'medium' : 'thin', color: { argb: borderHex } },
          bottom: { style: r === kpiStartBase + 2 ? 'medium' : 'thin', color: { argb: borderHex } },
          left: { style: c === startCol ? 'medium' : 'thin', color: { argb: borderHex } },
          right: { style: c === endCol ? 'medium' : 'thin', color: { argb: borderHex } }
        };
      }
    }

    const cLbl = ws.getRow(R(kpiStartBase)).getCell(C(startCol));
    cLbl.value = label;
    cLbl.font = fontSegoe(10, true, textHex);
    cLbl.alignment = alignCenter;

    const cVal = ws.getRow(R(kpiStartBase + 1)).getCell(C(startCol));
    cVal.value = { formula: formulaStr, result: resultVal };
    cVal.numFmt = '"Rs. " #,##0';
    cVal.font = fontSegoe(14.5, true, textHex);
    cVal.alignment = alignCenter;

    const cSub = ws.getRow(R(kpiStartBase + 2)).getCell(C(startCol));
    cSub.value = subtext;
    cSub.font = { name: 'Segoe UI', size: 9, bold: false, italic: true, color: { argb: subHex } };
    cSub.alignment = alignCenter;
  };

  styleCard(7, 8, 'FFE2EFDA', 'FFA9DFBF', '💰 کُل وصولی (Total Collected)', ref(4, totalBaseRow), totalMaint, subtextCollected, 'FF145A32', 'FF1E8449');
  styleCard(5, 6, 'FFFCE4D6', 'FFF5B7B1', '⚠️ کُل بقایا جات (Outstanding)', ref(5, totalBaseRow), totalArrears, subtextArrears, 'FFC00000', 'FFB03A2E');
  styleCard(3, 4, 'FFFFF2CC', 'FFF9E79F', '📉 کُل اخراجات (Expenses)', ref(2, 19), totalExpenses, subtextExpenses, 'FFB25900', 'FFD35400');
  styleCard(1, 2, 'FFD9E1F2', 'FFAEC6CF', '🏦 حتمی کیش بیلنس (Closing)', ref(2, 22), closingSavings, subtextClosing, 'FF1B4F72', 'FF2980B9');

  // Spacer (Base 30)
  ws.getRow(R(totalBaseRow + 6)).height = 8;

  // Flat Status Summary Line (Base 31)
  const statusBaseRow = totalBaseRow + 7;
  ws.mergeCells(R(statusBaseRow), C(1), R(statusBaseRow), C(8));
  const rowStatus = ws.getRow(R(statusBaseRow));
  rowStatus.height = 22;

  const partialSummaryStr = arrearsFlats.length > 0
    ? `${arrearsFlats.length} فلیٹ جزوی بقایا (${arrearsFlats.map(f => f.flat).filter(Boolean).join(', ')})`
    : '0 فلیٹ بقایا';
  const closedSummaryStr = closedFlats.length > 0
    ? `${closedFlats.length} گھر بند (${closedFlats.map(f => formatResidentDisplayName(f) || f.flat).filter(Boolean).join(', ')})`
    : 'تمام گھر آباد';
  const statusSummaryText = `🏢 فلیٹ اسٹیٹس سمری:  ${paidFlats.length} فلیٹ ادا شدہ (مکمل)   |   ${partialSummaryStr}   |   ${closedSummaryStr}   |   1 دکاندار`;

  const bannerCell = rowStatus.getCell(C(1));
  bannerCell.value = statusSummaryText;
  bannerCell.font = fontSegoe(10.5, true, 'FF2C3E50');
  bannerCell.alignment = alignCenter;

  for (let c = 1; c <= 8; c++) {
    const cell = rowStatus.getCell(C(c));
    cell.fill = fillSolid('FFF2F4F8');
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFBDC3C7' } },
      bottom: { style: 'thin', color: { argb: 'FFBDC3C7' } },
      left: { style: c === 1 ? 'thin' : undefined, color: { argb: 'FFBDC3C7' } },
      right: { style: c === 8 ? 'thin' : undefined, color: { argb: 'FFBDC3C7' } }
    };
  }

  // Spacer (Base 32)
  ws.getRow(R(totalBaseRow + 8)).height = 6;

  // Management Attribution Banner (Base 33)
  const mgrBaseRow = totalBaseRow + 9;
  ws.mergeCells(R(mgrBaseRow), C(1), R(mgrBaseRow), C(8));
  const rowMgr = ws.getRow(R(mgrBaseRow));
  rowMgr.height = 20;

  const mgrCell = rowMgr.getCell(C(1));
  mgrCell.value = '🏢 Maintenance Managed by: Hafiz Muhammad Saad  |  Al-Mustafa Heights 5-E-18/19';
  mgrCell.font = fontSegoe(10, true, 'FF1B365D');
  mgrCell.alignment = alignCenter;

  for (let c = 1; c <= 8; c++) {
    const cell = rowMgr.getCell(C(c));
    cell.fill = fillSolid('FFE9EEF4');
    cell.border = thinBorder;
  }

  // Bottom 7 blank gap rows
  for (let r = R(mgrBaseRow) + 1; r <= lastPrintRow; r++) {
    ws.getRow(r).height = 16;
  }
}

/**
 * Exports a single month formatted workbook
 */
export async function exportToExcel(monthKey, monthData, buildingName = 'AL MUSTAFA HEIGHTS 5-E-18/19') {
  if (!monthData) return;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hafiz Muhammad Saad - Al-Mustafa Heights Maintenance';
  wb.created = new Date();

  const ws = wb.addWorksheet(monthKey || 'Sheet1');
  populateMonthlyWorksheet(ws, monthKey, monthData, buildingName);

  const buffer = await wb.xlsx.writeBuffer();
  triggerBrowserDownload(buffer, `MAINTANENCE_SHEET_${monthKey}_${monthData.year || 2026}.xlsx`);
}

/**
 * Exports an all-in-one consolidated workbook with:
 * - Overview (ماہانہ جائزہ) tab with 7-row / 7-column margin gap
 * - Each monthly register in chronological order (Jan -> Dec)
 */
export async function exportAllMonthsToExcel(allMonthsData = {}, monthOrder = [], buildingName = 'AL MUSTAFA HEIGHTS 5-E-18/19') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hafiz Muhammad Saad - Al-Mustafa Heights Maintenance';
  wb.created = new Date();

  const sortedKeys = sortMonthsChronologically(monthOrder);

  const ROW_GAP = 7;
  const COL_GAP = 7;
  const R = (baseRow) => baseRow + ROW_GAP;
  const C = (baseCol) => baseCol + COL_GAP;
  const totalCols = sortedKeys.length + 2;
  const lastPrintCol = C(totalCols) + COL_GAP;
  const lastPrintRow = R(11) + ROW_GAP;

  // Tab 1: Multi-Month Overview (ماہانہ جائزہ)
  const overviewWs = wb.addWorksheet('ماہانہ جائزہ (Overview)', {
    views: [{ showGridLines: true, rightToLeft: false }],
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      printArea: `A1:${colLetter(lastPrintCol)}${lastPrintRow}`,
      horizontalCentered: true,
      verticalCentered: true
    }
  });

  const ovCols = [];
  for (let i = 1; i <= COL_GAP; i++) ovCols.push({ key: colLetter(i), width: 4.5 });
  ovCols.push({ key: colLetter(C(1)), width: 32 });
  sortedKeys.forEach((k, idx) => ovCols.push({ key: colLetter(C(idx + 2)), width: 18 }));
  ovCols.push({ key: colLetter(C(totalCols)), width: 22 });
  for (let i = 1; i <= COL_GAP; i++) ovCols.push({ key: colLetter(C(totalCols) + i), width: 4.5 });
  overviewWs.columns = ovCols;

  for (let r = 1; r <= ROW_GAP; r++) overviewWs.getRow(r).height = 16;

  // Header Banner
  overviewWs.mergeCells(R(2), C(1), R(3), C(totalCols));
  const head = overviewWs.getCell(R(2), C(1));
  head.value = `${buildingName} — سالانہ و ماہانہ مالیاتی جائزہ (ANNUAL LEDGER OVERVIEW 2026)`;
  head.font = fontSegoe(14, true, 'FFFFFFFF');
  head.alignment = alignCenter;

  for (let r = R(2); r <= R(3); r++) {
    for (let c = 1; c <= totalCols; c++) {
      overviewWs.getRow(r).getCell(C(c)).fill = fillSolid('FF1B365D');
    }
  }

  // Row 5 (Shifted): Column headers
  const row5 = overviewWs.getRow(R(5));
  row5.height = 26;
  row5.getCell(C(1)).value = 'مالیاتی خلاصہ (Financial Metrics)';
  row5.getCell(C(1)).font = fontSegoe(11, true, 'FFFFFFFF');
  row5.getCell(C(1)).fill = fillSolid('FF203764');
  row5.getCell(C(1)).alignment = alignCenter;

  sortedKeys.forEach((k, idx) => {
    const c = row5.getCell(C(idx + 2));
    c.value = `${k} 2026`;
    c.font = fontSegoe(11, true, 'FFFFFFFF');
    c.fill = fillSolid('FF203764');
    c.alignment = alignCenter;
  });

  const totCol = row5.getCell(C(totalCols));
  totCol.value = 'سالانہ مجموعہ (Total)';
  totCol.font = fontSegoe(11, true, 'FFFFFFFF');
  totCol.fill = fillSolid('FF203764');
  totCol.alignment = alignCenter;

  // Row 6 (Shifted): Collections
  const row6 = overviewWs.getRow(R(6));
  row6.getCell(C(1)).value = '💰 کُل وصول شدہ مینٹیننس (Collections)';
  row6.getCell(C(1)).font = fontSegoe(11, true, 'FF145A32');
  row6.getCell(C(1)).fill = fillSolid('FFE2EFDA');

  let grandCollections = 0;
  sortedKeys.forEach((k, idx) => {
    const mData = allMonthsData[k];
    const val = (mData?.flats || []).reduce((acc, f) => acc + (f.status !== 'closed' ? Number(f.paid || 0) : 0), 0);
    grandCollections += val;
    const c = row6.getCell(C(idx + 2));
    c.value = val;
    c.numFmt = '#,##0';
    c.font = fontSegoe(11, true, 'FF145A32');
    c.fill = fillSolid('FFE2EFDA');
    c.alignment = alignCenter;
  });
  const c6Tot = row6.getCell(C(totalCols));
  c6Tot.value = grandCollections;
  c6Tot.numFmt = '#,##0';
  c6Tot.font = fontSegoe(11, true, 'FF145A32');
  c6Tot.fill = fillSolid('FFE2EFDA');
  c6Tot.alignment = alignCenter;

  // Row 7 (Shifted): Expenses
  const row7 = overviewWs.getRow(R(7));
  row7.getCell(C(1)).value = '📉 کُل بلڈنگ اخراجات (Expenses)';
  row7.getCell(C(1)).font = fontSegoe(11, true, 'FFB25900');
  row7.getCell(C(1)).fill = fillSolid('FFFFF2CC');

  let grandExpenses = 0;
  sortedKeys.forEach((k, idx) => {
    const mData = allMonthsData[k];
    const val = (mData?.expenses || []).reduce((acc, e) => acc + Number(e.amount || 0), 0);
    grandExpenses += val;
    const c = row7.getCell(C(idx + 2));
    c.value = val;
    c.numFmt = '#,##0';
    c.font = fontSegoe(11, true, 'FFB25900');
    c.fill = fillSolid('FFFFF2CC');
    c.alignment = alignCenter;
  });
  const c7Tot = row7.getCell(C(totalCols));
  c7Tot.value = grandExpenses;
  c7Tot.numFmt = '#,##0';
  c7Tot.font = fontSegoe(11, true, 'FFB25900');
  c7Tot.fill = fillSolid('FFFFF2CC');
  c7Tot.alignment = alignCenter;

  // Row 8 (Shifted): Net monthly savings
  const row8 = overviewWs.getRow(R(8));
  row8.getCell(C(1)).value = '💵 ماہانہ نیٹ بچت / (خسارہ)';
  row8.getCell(C(1)).font = fontSegoe(11, true, 'FF000000');
  row8.getCell(C(1)).fill = fillSolid('FFFFFFFF');

  sortedKeys.forEach((k, idx) => {
    const mData = allMonthsData[k];
    const coll = (mData?.flats || []).reduce((acc, f) => acc + (f.status !== 'closed' ? Number(f.paid || 0) : 0), 0);
    const exp = (mData?.expenses || []).reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const diff = coll - exp;
    const c = row8.getCell(C(idx + 2));
    c.value = diff;
    c.numFmt = '#,##0';
    c.font = fontSegoe(11, true, diff >= 0 ? 'FF145A32' : 'FFC00000');
    c.fill = fillSolid('FFFFFFFF');
    c.alignment = alignCenter;
  });
  const c8Tot = row8.getCell(C(totalCols));
  c8Tot.value = grandCollections - grandExpenses;
  c8Tot.numFmt = '#,##0';
  c8Tot.font = fontSegoe(11, true, 'FF145A32');
  c8Tot.fill = fillSolid('FFFFFFFF');
  c8Tot.alignment = alignCenter;

  // Row 9 (Shifted): Total Arrears
  const row9 = overviewWs.getRow(R(9));
  row9.getCell(C(1)).value = '⚠️ کُل بقایا جات (Outstanding Arrears)';
  row9.getCell(C(1)).font = fontSegoe(11, true, 'FFC00000');
  row9.getCell(C(1)).fill = fillSolid('FFFCE4D6');

  sortedKeys.forEach((k, idx) => {
    const mData = allMonthsData[k];
    const arr = (mData?.flats || []).reduce((acc, f) => acc + (f.status !== 'closed' ? Number(f.arrears || 0) : 0), 0);
    const c = row9.getCell(C(idx + 2));
    c.value = arr;
    c.numFmt = '#,##0';
    c.font = fontSegoe(11, true, 'FFC00000');
    c.fill = fillSolid('FFFCE4D6');
    c.alignment = alignCenter;
  });
  const latestMonthKey = sortedKeys[sortedKeys.length - 1];
  const latestArr = (allMonthsData[latestMonthKey]?.flats || []).reduce((acc, f) => acc + (f.status !== 'closed' ? Number(f.arrears || 0) : 0), 0);
  const c9Tot = row9.getCell(C(totalCols));
  c9Tot.value = latestArr;
  c9Tot.numFmt = '#,##0';
  c9Tot.font = fontSegoe(11, true, 'FFC00000');
  c9Tot.fill = fillSolid('FFFCE4D6');
  c9Tot.alignment = alignCenter;

  // Add borders to Overview
  for (let r = R(5); r <= R(9); r++) {
    for (let c = 1; c <= totalCols; c++) {
      overviewWs.getRow(r).getCell(C(c)).border = thinBorder;
    }
  }

  // Row 11 (Shifted): Management Attribution
  overviewWs.mergeCells(R(11), C(1), R(11), C(totalCols));
  const ovMgr = overviewWs.getCell(R(11), C(1));
  ovMgr.value = '🏢 Building Maintenance Managed by: Hafiz Muhammad Saad  |  Al-Mustafa Heights 5-E-18/19';
  ovMgr.font = fontSegoe(10.5, true, 'FF1B365D');
  ovMgr.alignment = alignCenter;
  for (let c = 1; c <= totalCols; c++) {
    const cell = overviewWs.getRow(R(11)).getCell(C(c));
    cell.fill = fillSolid('FFE9EEF4');
    cell.border = thinBorder;
  }

  for (let r = R(11) + 1; r <= lastPrintRow; r++) {
    overviewWs.getRow(r).height = 16;
  }

  // Populate each individual month sheet in chronological order (Jan -> Dec)
  sortedKeys.forEach(mKey => {
    const mData = allMonthsData[mKey];
    if (mData) {
      const monthWs = wb.addWorksheet(mKey);
      populateMonthlyWorksheet(monthWs, mKey, mData, buildingName);
    }
  });

  const buffer = await wb.xlsx.writeBuffer();
  triggerBrowserDownload(buffer, `AL_MUSTAFA_HEIGHTS_MASTER_MAINTENANCE_REGISTER_2026.xlsx`);
}

function triggerBrowserDownload(buffer, filename) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
