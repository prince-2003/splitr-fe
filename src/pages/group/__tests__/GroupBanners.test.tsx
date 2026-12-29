import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Group } from "@/domain/types";
import { GroupBanners } from "@/pages/group/GroupBanners";

const baseGroup: Group = {
  id: "g1",
  name: "Bob",
  category: "default",
  memberIds: ["u1", "u2"],
};

function renderBanners(props: Partial<Parameters<typeof GroupBanners>[0]> = {}) {
  const onAcceptDirect = vi.fn(async () => {});
  const onDeclineDirect = vi.fn(async () => {});
  render(
    <GroupBanners
      activeGroup={baseGroup}
      currentUserId="u1"
      hasWriteAccess
      hasGroupSecret
      isArchived={false}
      onJoinGroup={() => {}}
      isDirectPending={false}
      isDirectDeclined={false}
      isInvitedPerson={false}
      inviterName="Alice"
      onAcceptDirect={onAcceptDirect}
      onDeclineDirect={onDeclineDirect}
      {...props}
    />
  );
  return { onAcceptDirect, onDeclineDirect };
}

describe("GroupBanners direct-invite states", () => {
  it("shows the inviter's name and Accept/Decline for the invited person", async () => {
    const { onAcceptDirect } = renderBanners({
      isDirectPending: true,
      isInvitedPerson: true,
      inviterName: "Alice",
    });
    expect(screen.getByText(/Alice/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onAcceptDirect).toHaveBeenCalled();
  });

  it("decline needs a second confirming tap before it fires", async () => {
    const { onDeclineDirect } = renderBanners({
      isDirectPending: true,
      isInvitedPerson: true,
      inviterName: "Alice",
    });
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(onDeclineDirect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onDeclineDirect).toHaveBeenCalled();
  });

  it("shows a generic waiting message with no name or controls for the creator", () => {
    renderBanners({
      isDirectPending: true,
      isInvitedPerson: false,
      inviterName: "Alice",
    });
    expect(screen.queryByText(/Alice/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Decline" })).toBeNull();
    expect(screen.getByText(/waiting/i)).toBeTruthy();
  });

  it("shows an inactive message with no controls once declined, for either side", () => {
    renderBanners({ isDirectDeclined: true, isInvitedPerson: true });
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Decline" })).toBeNull();
    expect(screen.getByText(/declined/i)).toBeTruthy();
  });
});
