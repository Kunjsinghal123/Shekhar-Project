export const DEFAULT_VAT_RATE = 20;

export const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

export interface VatUnitInput {
  /** Unit price entered (net if pricesIncludeVat = false, gross if pricesIncludeVat = true) */
  base: number;
  /** VAT rate in percent (e.g. 20) */
  rate: number;
}

export interface VatUnitResult {
  netBefore: number;   // net before discount
  netDiscount: number; // discount (net)
  net: number;         // net after discount (taxable amount)
  vat: number;         // VAT amount (20%)
  gross: number;       // net + vat (gross payable)
}

export interface VatTotals {
  subtotal: number;    // sum of net before discount
  discount: number;    // sum of net discount
  vat: number;         // total VAT (taxAmount)
  grandTotal: number;  // subtotal - discount + vat
  units: VatUnitResult[];
}

/**
 * Calculates VAT for given units with pro-rata discount allocation.
 */
export function calculateVat(
  units: VatUnitInput[],
  discountInput = 0,
  pricesIncludeVat = false,
): VatTotals {
  const totalBase = round2(units.reduce((s, u) => s + (u.base || 0), 0));
  const safeDiscount = Math.max(0, Math.min(discountInput || 0, totalBase));

  let allocated = 0;

  const results: VatUnitResult[] = units.map((u, i) => {
    const isLast = i === units.length - 1;
    const disc = isLast
      ? Math.max(0, round2(safeDiscount - allocated))
      : totalBase > 0
        ? round2((safeDiscount * u.base) / totalBase)
        : 0;
    allocated = round2(allocated + disc);

    const rate = u.rate !== undefined && u.rate !== null ? Number(u.rate) : DEFAULT_VAT_RATE;
    const factor = 1 + rate / 100;
    const baseAfter = round2(u.base - disc);

    let net: number, vat: number, gross: number;
    if (pricesIncludeVat) {
      gross = baseAfter;
      net = round2(gross / factor);
      vat = round2(gross - net);
    } else {
      net = baseAfter;
      vat = round2((net * rate) / 100);
      gross = round2(net + vat);
    }

    const netBefore = round2(pricesIncludeVat ? u.base / factor : u.base);
    return {
      netBefore,
      netDiscount: round2(netBefore - net),
      net,
      vat,
      gross,
    };
  });

  const subtotal = round2(results.reduce((s, r) => s + r.netBefore, 0));
  const discount = round2(results.reduce((s, r) => s + r.netDiscount, 0));
  const vat = round2(results.reduce((s, r) => s + r.vat, 0));
  const grandTotal = round2(results.reduce((s, r) => s + r.gross, 0));

  return { subtotal, discount, vat, grandTotal, units: results };
}

/**
 * Quick helper for calculating a single item's VAT breakdown
 */
export function calculateSingleItemVat(
  unitPrice: number,
  quantity = 1,
  rate = DEFAULT_VAT_RATE,
  pricesIncludeVat = false,
) {
  const baseTotal = (unitPrice || 0) * (quantity || 1);
  const factor = 1 + rate / 100;

  if (pricesIncludeVat) {
    const grossTotal = round2(baseTotal);
    const netTotal = round2(grossTotal / factor);
    const vatTotal = round2(grossTotal - netTotal);
    const netUnit = round2(netTotal / (quantity || 1));
    return { netUnit, netTotal, vatTotal, grossTotal, vatRate: rate };
  } else {
    const netTotal = round2(baseTotal);
    const vatTotal = round2((netTotal * rate) / 100);
    const grossTotal = round2(netTotal + vatTotal);
    const netUnit = round2(unitPrice);
    return { netUnit, netTotal, vatTotal, grossTotal, vatRate: rate };
  }
}
