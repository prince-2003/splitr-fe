import {
  computeGroupBalances,
  getUserImpactOnExpense,
  isActiveExpense,
  settlementStatusOf,
  shareOf,
  toPaise,
} from "@/domain/ledger/balances";
import { computeGroupBalancesWithKitty, isKittyMoney, ownKittyAmount } from "@/domain/ledger/kitty";
import type { Expense, Group, Settlement } from "@/domain/types";

/** One person's balance in a group, taken apart: paid − share + sent − received − returned + kitty = balance. */
export function balanceBreakdown(
  group: Group,
  expenses: Expense[],
  settlements: Settlement[],
  me: string
) {
  let share = 0;
  let paid = 0;
  let sent = 0;
  let received = 0;
  let pendingSent = 0;
  let returned = 0;
  let handled = 0;
  const items: { expense: Expense; impact: number }[] = [];
  for (const expense of expenses) {
    if (!isActiveExpense(expense)) continue;
    const net = getUserImpactOnExpense(expense, me);
    if (!isKittyMoney(expense)) {
      share += toPaise(shareOf(expense.splits, me) ?? 0);
      if (expense.paidBy === me) paid += toPaise(expense.amount);
      if (net !== 0) items.push({ expense, impact: net });
      continue;
    }
    // Only their own money is named; whatever else passed through a holder's hands stays in `handled`.
    const own = ownKittyAmount(expense, me);
    let named = 0;
    if (expense.kind === "kitty_topup") {
      paid += toPaise(own);
      named = toPaise(own);
    } else if (expense.kind === "kitty_refund") {
      returned += toPaise(own);
      named = -toPaise(own);
    } else {
      share += toPaise(own);
      named = -toPaise(own);
    }
    handled += toPaise(net) - named;
    if (own !== 0) items.push({ expense, impact: own });
  }
  for (const st of settlements) {
    const status = settlementStatusOf(st);
    if (status === "pending" && st.from === me) pendingSent += toPaise(st.amount);
    if (status !== "confirmed") continue;
    if (st.from === me) sent += toPaise(st.amount);
    if (st.to === me) received += toPaise(st.amount);
  }
  const balance = computeGroupBalancesWithKitty(group, expenses, settlements).balances[me] ?? 0;
  const raw = computeGroupBalances(group.memberIds, expenses, settlements)[me] ?? 0;
  items.sort((a, b) => b.expense.date.localeCompare(a.expense.date));
  return {
    share: share / 100,
    paid: paid / 100,
    sent: sent / 100,
    received: received / 100,
    pendingSent: pendingSent / 100,
    returned: returned / 100,
    kitty: (toPaise(balance) - toPaise(raw) + handled) / 100,
    balance,
    items,
  };
}

/** Expenses where one of the two paid and the other had a share. Positive: the friend's share of yours. */
export function expensesBetween(expenses: Expense[], me: string, friend: string) {
  return expenses
    .flatMap((expense) => {
      if (!isActiveExpense(expense) || expense.source === "kitty") return [];
      if (expense.kind && expense.kind !== "standard") return [];
      const youPaid = expense.paidBy === me;
      if (!youPaid && expense.paidBy !== friend) return [];
      const share = shareOf(expense.splits, youPaid ? friend : me);
      return share ? [{ expense, youPaid, share }] : [];
    })
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date));
}
