import { BadRequestException } from '@nestjs/common';

export const DEFAULT_VAT_RATE = 20;

export const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

export interface VatUnitInput {
  /** Unit price exactly as entered (net or gross depending on pricesIncludeVat) */
  base: number;
  /** VAT rate in percent, e.g. 20 */
  rate: number;
}

export interface VatUnitResult {
  netBefore: number;   // net before discount
  netDiscount: number; // discount (net)
  net: number;         // net after discount (taxable amount)
  vat: number;
  gross: number;       // net + vat
}

export interface VatTotals {
  subtotal: number;    // sum of net before discount
  discount: number;    // sum of net discount
  vat: number;
  grandTotal: number;  // subtotal - discount + vat
  units: VatUnitResult[];
}

/**
 * Per-unit VAT calculation.
 * - discountInput is in the same basis as prices (gross if pricesIncludeVat, else net)
 * - discount is allocated pro-rata across units, so mixed VAT rates stay correct
 * - every unit is rounded to 2dp and totals are sums of rounded units
 */
export function calculateVat(
  units: VatUnitInput[],
  discountInput = 0,
  pricesIncludeVat = false,
): VatTotals {
  const totalBase = round2(units.reduce((s, u) => s + u.base, 0));

  if (discountInput < 0) throw new BadRequestException('Discount cannot be negative');
  if (discountInput > totalBase) throw new BadRequestException('Discount cannot exceed the total amount');

  let allocated = 0;

  const results: VatUnitResult[] = units.map((u, i) => {
    const isLast = i === units.length - 1;
    const disc = isLast
      ? Math.max(0, round2(discountInput - allocated))
      : totalBase > 0
        ? round2((discountInput * u.base) / totalBase)
        : 0;
    allocated = round2(allocated + disc);

    const factor = 1 + u.rate / 100;
    const baseAfter = round2(u.base - disc);

    let net: number, vat: number, gross: number;
    if (pricesIncludeVat) {
      gross = baseAfter;
      net = round2(gross / factor);
      vat = round2(gross - net);
    } else {
      net = baseAfter;
      vat = round2((net * u.rate) / 100);
      gross = round2(net + vat);
    }

    const netBefore = round2(pricesIncludeVat ? u.base / factor : u.base);
    return { netBefore, netDiscount: round2(netBefore - net), net, vat, gross };
  });

  const subtotal = round2(results.reduce((s, r) => s + r.netBefore, 0));
  const discount = round2(results.reduce((s, r) => s + r.netDiscount, 0));
  const vat = round2(results.reduce((s, r) => s + r.vat, 0));
  const grandTotal = round2(results.reduce((s, r) => s + r.gross, 0));

  return { subtotal, discount, vat, grandTotal, units: results };
}