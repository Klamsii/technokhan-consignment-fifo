# TechnoKhan Consignment FIFO

A small TypeScript library for allocating consignment sales to inventory batches in arrival order. Each unit retains its original transfer price. Batches supplied by the caller include quantities already sold, returned or bought out.

The library was extracted from the consignment logic in TechnoKhan ERP. The public package runs on its own with no dependencies, database connection or access to an ERP instance. Examples and tests use synthetic inventory.

## Example

```ts
import { splitSaleByLayers } from './consignment-layers.ts';

const sale = splitSaleByLayers(7, [
  { id: 'batch-a', transferPrice: 120, quantity: 4, soldQty: 0, returnedQty: 0 },
  { id: 'batch-b', transferPrice: 150, quantity: 6, soldQty: 0, returnedQty: 0 },
], 200);

console.log(sale.amount); // 930
console.log(sale.uncovered); // 0
```

Pass batches oldest first, with finite quantities and prices in consistent units. The fallback price applies only to units that no batch covers. Persist and round amounts according to your application's accounting rules. The library uses JavaScript numbers and does not update inventory.

## Tests

Run `node --test` with Node.js 22.18 or later. The tests cover arrival order, historical prices, returns and buyouts, fractional quantities, and fallback handling.

## License

MIT
