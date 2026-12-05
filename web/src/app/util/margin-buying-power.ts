/**
 * How Robinhood's buying power works, from the Individual account sidebar on Dec 5 2026:
 * excess equity = portfolio value minus the total maintenance requirement ($29,505.87 - $20,961.54 = $8,544.33);
 * options, futures and crypto buying power equal that excess; stock buying power is four times it ($34,177.31),
 * which assumes a stock that only needs 25% of its price held back.
 */

/** Stocks that need only a quarter of their price held back are bought at four times the excess. */
export const BUYING_POWER_MULTIPLIER = 4;

export interface BuyingPower {
  /** Portfolio value minus the total maintenance requirement; null when either is unknown. */
  excess: number | null;
  /** Options, futures and crypto buying power: the excess itself. */
  cashOnly: number | null;
  /** Stock buying power: the excess times four. */
  stock: number | null;
}

export function buyingPowerFrom(portfolio: number | null, maintenance: number | null): BuyingPower {
  if (portfolio == null || maintenance == null) {
    return { excess: null, cashOnly: null, stock: null };
  }
  const excess = Math.round((portfolio - maintenance) * 100) / 100;
  return { excess, cashOnly: excess, stock: Math.round(excess * BUYING_POWER_MULTIPLIER * 100) / 100 };
}

/** How much more of a stock with this maintenance ratio (in percent) the excess equity would carry. */
export function stockRoom(excess: number | null, ratioPercent: number): number | null {
  if (excess == null || ratioPercent <= 0) {
    return null;
  }
  return Math.round((excess / (ratioPercent / 100)) * 100) / 100;
}
