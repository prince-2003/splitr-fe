import { CurrencyText } from "@/components/CurrencyText";
import { getUserImpactOnExpense } from "@/domain/ledger/balances";
import { isKittyMoney, ownKittyAmount } from "@/domain/ledger/kitty";
import type { Expense } from "@/domain/types";

/** The right-hand figure of an active expense row. */
export function ImpactAmount({ expense, currentUserId }: { expense: Expense; currentUserId: string }) {
  const kitty = isKittyMoney(expense);
  // A top-up row already says who added how much, so it has no figure of its own.
  const amount = !currentUserId
    ? 0
    : !kitty
      ? getUserImpactOnExpense(expense, currentUserId)
      : expense.kind === "kitty_topup"
        ? 0
        : ownKittyAmount(expense, currentUserId);

  if (Math.abs(amount) < 0.01) {
    return (
      <span className="text-mono-md text-light-on-surface-muted block">
        <span aria-hidden="true">—</span>
        <span className="sr-only">No change for you</span>
      </span>
    );
  }
  if (!kitty) {
    return <CurrencyText amount={amount} showSign semantic className="text-mono-md font-semibold block" />;
  }
  return (
    <span className="block">
      <CurrencyText amount={amount} className="text-mono-md font-semibold text-light-on-surface block" />
      <span className="block text-caption text-light-on-surface-muted">
        {expense.kind === "kitty_refund" ? "back to you" : "your share"}
      </span>
    </span>
  );
}
