export const MRP_BELOW_PRICE_MESSAGE = 'MRP must be the same as or higher than the sale price';

export function percentOff(pricePaise: number, mrpPaise: number | null | undefined): number {
  if (mrpPaise == null || mrpPaise <= pricePaise) return 0;
  return Math.floor(((mrpPaise - pricePaise) * 100) / mrpPaise);
}

export function savingsPaise(pricePaise: number, mrpPaise: number | null | undefined, quantity: number): number {
  if (mrpPaise == null || mrpPaise <= pricePaise) return 0;
  return (mrpPaise - pricePaise) * quantity;
}

export interface OrderTotalsInput {
  itemTotalPaise: number;
  discountPaise: number;
  deliveryFeePaise: number;
  codFeePaise: number;
}

export interface OrderTotals extends OrderTotalsInput {
  totalPaise: number;
}

// Single source of truth for how an order total is built.
// total = items - discount + delivery + COD handling (never below zero).
export function computeOrderTotals(input: OrderTotalsInput): OrderTotals {
  const discountPaise = Math.max(0, Math.min(input.discountPaise, input.itemTotalPaise));
  const totalPaise = Math.max(0, input.itemTotalPaise - discountPaise + input.deliveryFeePaise + input.codFeePaise);
  return { ...input, discountPaise, totalPaise };
}
