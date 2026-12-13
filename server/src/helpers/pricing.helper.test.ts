import assert from "node:assert/strict";
import test from "node:test";
import { PricingConfig } from "../constants/businessPlan.constants";
import {
  calculateBillingTotal,
  calculateOrderPrice,
  validatePricingTiers,
} from "./pricing.helper";

// The Business Growth Plan ladder: a band's rate applies only to the
// deliveries inside that band, and volume past the top band keeps moving at
// the overflow rate while the team agrees a custom plan.
const monthlyLadder: PricingConfig = {
  tiers: [
    { minQuantity: 0, maxQuantity: 90, pricePerUnit: 1800 },
    { minQuantity: 91, maxQuantity: 135, pricePerUnit: 1700 },
    { minQuantity: 136, maxQuantity: 180, pricePerUnit: 1500 },
    { minQuantity: 181, maxQuantity: 280, pricePerUnit: 1350 },
    { minQuantity: 281, maxQuantity: 380, pricePerUnit: 1150 },
    { minQuantity: 381, maxQuantity: 480, pricePerUnit: 1000 },
    { minQuantity: 481, maxQuantity: null, isCustom: true },
  ],
  overflowRate: 1000,
};

test("volume ladder billing", async (t) => {
  await t.test("is a valid pricing configuration", () => {
    assert.deepEqual(validatePricingTiers(monthlyLadder), []);
  });

  await t.test("charges each band's rate only inside that band", () => {
    assert.equal(calculateBillingTotal(monthlyLadder, 90).total, 162_000);
    assert.equal(calculateBillingTotal(monthlyLadder, 91).total, 163_700);
    assert.equal(calculateBillingTotal(monthlyLadder, 100).total, 179_000);
    assert.equal(calculateBillingTotal(monthlyLadder, 480).total, 656_000);
  });

  await t.test("bills volume past the top band at the overflow rate", () => {
    const { total, breakdown } = calculateBillingTotal(monthlyLadder, 500);

    assert.equal(total, 676_000);
    assert.deepEqual(breakdown.at(-1), {
      tierLabel: "Extra deliveries",
      quantity: 20,
      unitPrice: 1000,
      subtotal: 20_000,
      type: "overflow",
    });
  });

  await t.test("prices the next order from the band it lands in", () => {
    assert.equal(calculateOrderPrice(monthlyLadder, 0), 1800);
    assert.equal(calculateOrderPrice(monthlyLadder, 89), 1800);
    assert.equal(calculateOrderPrice(monthlyLadder, 90), 1700);
    assert.equal(calculateOrderPrice(monthlyLadder, 479), 1000);
    assert.equal(calculateOrderPrice(monthlyLadder, 480), 1000);
  });
});
