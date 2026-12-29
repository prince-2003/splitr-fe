import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAddExpenseAccess } from "@/app/useAddExpenseAccess";
import { useOverlayActions } from "@/app/useOverlayActions";
import type { Overlays } from "@/app/useOverlays";
import { Sidebar } from "@/app/shell/Sidebar";
import { PeopleFields } from "@/features/expenses/form/PeopleFields";
import { useExpenseForm } from "@/features/expenses/useExpenseForm";
import { queryClient } from "@/lib/queryClient";
import { queryKeys } from "@/lib/queryKeys";
import { useAppStore } from "@/store";
import type { Group, Person } from "@/domain/types";

const alice: Person = { id: "u1", name: "Alice", email: "alice@example.com" };
const bob: Person = { id: "u2", name: "Bob", email: "bob@example.com" };
const token = { groupSecret: "s", keyRegistered: true, trustedForAccount: true, personId: "u1" };
const open: Group = { id: "g1", name: "Goa", category: "trip", memberIds: ["u1", "u2"] };
const direct: Group = { id: "gd", name: "Alice & Bob", category: "default", memberIds: ["u1", "u2"], isDirect: true };

const closed: [string, Group][] = [
  ["waiting for an answer", { ...direct, directPendingAcceptBy: "u2" }],
  ["declined", { ...direct, directPendingAcceptBy: "u2", directDeclinedAt: "2026-12-01T00:00:00Z" }],
];

describe.each(closed)("no new expense on a 1:1 that is %s", (_label, locked) => {
  beforeEach(() => {
    localStorage.clear();
    queryClient.clear();
    useAppStore.setState({
      currentUser: alice,
      tokens: { g1: token, gd: token },
      activeNav: "dashboard",
      activeGroupId: null,
    });
  });

  afterEach(() => vi.restoreAllMocks());

  const access = (groups: Group[]) =>
    renderHook(() => useAddExpenseAccess(groups)).result.current.canAddExpense;

  it("blocks the global shortcut on that group and when it is the only group", () => {
    expect(access([locked])).toBe(false);
    useAppStore.setState({ activeNav: "group", activeGroupId: "gd" });
    expect(access([open, locked])).toBe(false);
  });

  it("disables the sidebar button when it is the only group", () => {
    render(
      <Sidebar
        groups={[locked]}
        expenses={[]}
        settlements={[]}
        hasTrustedAccountAccess
        onNewExpense={vi.fn()}
        onNewGroup={vi.fn()}
        onOpenIdentity={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /new expense/i }).getAttribute("aria-disabled")).toBe("true");
  });

  it("does not preselect it in the form", () => {
    const { result } = renderHook(() =>
      useExpenseForm({
        isOpen: true,
        activeGroupId: "gd",
        groups: [locked, open],
        people: [alice, bob],
        currentUserId: "u1",
        tokens: { g1: token, gd: token },
        onSave: vi.fn(async () => {}),
        onClose: vi.fn(),
      })
    );
    expect(result.current.groupId).toBe("g1");
  });

  it("cannot be picked in the form's group list", () => {
    const form = { groupId: "g1", paidBy: "u1", groupMembers: [alice, bob], handleGroupChange: vi.fn(), setPaidBy: vi.fn() };
    render(
      <PeopleFields
        form={form as unknown as Parameters<typeof PeopleFields>[0]["form"]}
        groups={[open, locked]}
        tokens={{ g1: token, gd: token }}
        currentUserId="u1"
        isEditing={false}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /^group/i }));
    const option = screen.getByRole("option", { name: /alice & bob/i });
    fireEvent.click(option);
    expect(form.handleGroupChange).not.toHaveBeenCalled();
  });

  it("says why instead of opening the form from a friend", async () => {
    const setExpenseModalOpen = vi.fn();
    const pushToast = vi.fn();
    useAppStore.setState({
      pushToast,
      setActiveNav: vi.fn(),
      ensureDirectGroup: vi.fn(async () => {
        queryClient.setQueryData(queryKeys.groupDetail("gd"), { ...locked, _id: "gd" });
        return "gd";
      }),
    });
    const overlays = {
      splittingFriendId: null,
      setSplittingFriendId: vi.fn(),
      setEditingExpense: vi.fn(),
      setExpensePrefill: vi.fn(),
      setExpenseModalOpen,
    } as unknown as Overlays;
    const { result } = renderHook(() =>
      useOverlayActions(overlays, { canAddExpense: true, verifiedGroupId: "g1", activeGroup: undefined })
    );

    await act(() => result.current.handleSplitWithFriend(bob));

    expect(setExpenseModalOpen).not.toHaveBeenCalled();
    expect(pushToast).toHaveBeenCalledWith(expect.stringMatching(/invite/i), "info");
  });
});
