export type BudgetInput = {
  guests: number;
  nights: number;
  /** Rent in pesos, cleaning excluded when the host charges it apart. */
  rent: number;
  /** Cleaning charged apart. Zero when the rent already includes it. */
  cleaning: number;
  food: number;
  drinks: number;
  transport: number;
  other: number;
  /** Share of the rent paid to book, 0–1. */
  bookingShare: number;
  /** Refundable deposit in pesos. Not a cost. */
  deposit: number;
};

export type BudgetLine = { key: string; label: string; amount: number };

export type BudgetResult = {
  lines: BudgetLine[];
  groupTotal: number;
  perPerson: number;
  perPersonPerNight: number;
  toBook: number;
  remaining: number;
  /** Paid at check-in and returned afterwards; never part of the totals. */
  deposit: number;
};

const money = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

export function computeBudget(input: BudgetInput): BudgetResult {
  const lines: BudgetLine[] = [
    { key: "rent", label: "Alquiler", amount: money(input.rent) },
    { key: "cleaning", label: "Limpieza", amount: money(input.cleaning) },
    { key: "food", label: "Comida", amount: money(input.food) },
    { key: "drinks", label: "Bebidas", amount: money(input.drinks) },
    { key: "transport", label: "Transporte", amount: money(input.transport) },
    { key: "other", label: "Otros", amount: money(input.other) },
  ];
  const groupTotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const guests = Math.max(1, Math.floor(input.guests) || 1);
  const nights = Math.max(1, input.nights);
  const toBook = Math.round(money(input.rent) * Math.min(1, money(input.bookingShare)));

  return {
    lines,
    groupTotal,
    perPerson: Math.round(groupTotal / guests),
    perPersonPerNight: Math.round(groupTotal / guests / nights),
    toBook,
    remaining: groupTotal - toBook,
    deposit: money(input.deposit),
  };
}
