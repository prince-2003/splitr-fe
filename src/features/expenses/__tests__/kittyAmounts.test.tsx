import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Expense } from "@/domain/types";
import { paidLine } from "@/domain/ledger/kitty";
import { ImpactAmount } from "@/features/expenses/ImpactAmount";

const expense = (overrides: Partial<Expense>): Expense =>
  ({
    id: "e1",
    groupId: "g1",
    title: "Dinner",
    amount: 600,
    paidBy: "holder",
    splits: [
      { personId: "holder", share: 300 },
      { personId: "friend", share: 300 },
    ],
    ...overrides,
  }) as Expense;

const spend = expense({ source: "kitty" });
const topUp = expense({ kind: "kitty_topup", paidBy: "friend", splits: [{ personId: "holder", share: 600 }] });
const refund = expense({ kind: "kitty_refund" });

const show = (e: Expense, me: string) =>
  render(<ImpactAmount expense={e} currentUserId={me} />).container;

describe("kitty money is not shown as owed or lent", () => {
  it.each(["holder", "friend"])("kitty spend shows %s their share, unsigned and uncoloured", (me) => {
    const el = show(spend, me);
    expect(el).toHaveTextContent("₹300");
    expect(el).toHaveTextContent("your share");
    expect(el.textContent).not.toMatch(/[+-]₹/);
    expect(el.innerHTML).not.toMatch(/text-light-(success|error)/);
  });

  it("kitty refund shows what comes back", () => {
    expect(show(refund, "friend")).toHaveTextContent("₹300back to you");
  });

  it.each(["holder", "friend"])("top-up shows %s no amount", (me) => {
    show(topUp, me);
    expect(screen.getByText("No change for you")).toBeInTheDocument();
  });

  it("someone outside the split sees a dash", () => {
    show(spend, "other");
    expect(screen.getByText("No change for you")).toBeInTheDocument();
  });

  it("personal expenses keep the signed amount", () => {
    expect(show(expense({}), "friend").textContent).toMatch(/-₹300/);
  });

  it("says where the money moved", () => {
    expect(paidLine(spend, "Asha")).toBe("From kitty");
    expect(paidLine(topUp, "You")).toBe("You topped up");
    expect(paidLine(refund, "Asha")).toBe("Returned");
    expect(paidLine(expense({}), "Asha")).toBe("Asha paid");
  });
});
