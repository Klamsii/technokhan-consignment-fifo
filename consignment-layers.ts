export interface ConsignmentLayer {
  id: string;
  transferPrice: number;
  quantity: number;
  soldQty: number;
  returnedQty: number;
  boughtOutQty?: number;
}

export interface TakenLayer {
  /** Null identifies the quantity priced with the fallback. */
  batchId: string | null;
  qty: number;
  price: number;
}

export interface LayeredSale {
  amount: number;
  layers: TakenLayer[];
  unitPrice: number;
  uncovered: number;
}

/** Remaining quantity after previous sales, returns and buyouts. */
export function remainingOf(batch: ConsignmentLayer): number {
  return Math.max(
    0,
    Number(batch.quantity || 0) -
      Number(batch.soldQty || 0) -
      Number(batch.returnedQty || 0) -
      Number(batch.boughtOutQty || 0),
  );
}

/**
 * Allocate a sale to the supplied batches, oldest first. The caller supplies
 * arrival order and persists the resulting allocation in its own transaction.
 */
export function splitSaleByLayers(
  qty: number,
  batches: readonly ConsignmentLayer[],
  fallbackPrice: number,
): LayeredSale {
  const layers: TakenLayer[] = [];
  const total = Number(qty || 0);
  let left = total;
  let amount = 0;

  if (left <= 0) {
    return { amount: 0, layers, unitPrice: 0, uncovered: 0 };
  }

  for (const batch of batches || []) {
    if (left <= 0) break;
    const remaining = remainingOf(batch);
    if (remaining <= 0) continue;
    const taken = Math.min(left, remaining);
    const price = Number(batch.transferPrice || 0);
    amount += taken * price;
    layers.push({ batchId: batch.id, qty: taken, price });
    left -= taken;
  }

  const uncovered = left > 0 ? left : 0;
  if (uncovered > 0) {
    const price = Number(fallbackPrice || 0);
    amount += uncovered * price;
    layers.push({ batchId: null, qty: uncovered, price });
  }

  return { amount, layers, unitPrice: amount / total, uncovered };
}

/** Format the allocation in Kazakhstani tenge, as displayed by TechnoKhan. */
export function describeLayers(layers: readonly TakenLayer[]): string {
  return layers.map(({ qty, price }) => `${qty} шт х ${Math.round(price)} ₸`).join(' + ');
}
