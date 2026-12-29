import type { Group } from "@/domain/types";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ConfirmAction } from "@/components/ConfirmAction";
import { Icon } from "@/components/Icon";

interface GroupBannersProps {
  activeGroup: Group;
  currentUserId: string;
  hasWriteAccess: boolean;
  hasGroupSecret: boolean;
  isArchived: boolean;
  groupError?: string;
  onJoinGroup: (groupId: string) => void;
  isDirectPending?: boolean;
  isDirectDeclined?: boolean;
  isInvitedPerson?: boolean;
  inviterName?: string;
  onAcceptDirect?: () => void | Promise<void>;
  onDeclineDirect?: () => void | Promise<void>;
}

export function GroupBanners({
  activeGroup,
  currentUserId,
  hasWriteAccess,
  hasGroupSecret,
  isArchived,
  groupError,
  onJoinGroup,
  isDirectPending = false,
  isDirectDeclined = false,
  isInvitedPerson = false,
  inviterName,
  onAcceptDirect,
  onDeclineDirect,
}: GroupBannersProps) {
  return (
    <>
      {/* Direct-ledger invite: still pending */}
      {isDirectPending && !isDirectDeclined && isInvitedPerson && (
        <Card variant="amber" padding="md" className="flex flex-col gap-3">
          <div className="flex items-start gap-2.5">
            <Icon name="person_add" size={16} className="shrink-0 mt-0.5" />
            <p className="text-body-sm font-medium">
              <strong className="font-semibold">{inviterName ?? "Someone"}</strong>{" "}
              wants to split expenses with you here.
            </p>
          </div>
          <div className="flex gap-2 justify-end">
            <ConfirmAction
              idleLabel="Decline"
              confirmLabel="Confirm"
              variant="danger"
              compact
              onConfirm={() => onDeclineDirect?.()}
            />
            <Button variant="primary" size="sm" onClick={() => onAcceptDirect?.()}>
              Accept
            </Button>
          </div>
        </Card>
      )}

      {isDirectPending && !isDirectDeclined && !isInvitedPerson && (
        <Card variant="subtle" padding="sm" className="flex items-center gap-2.5">
          <Icon
            name="info"
            size={16}
            className="text-light-on-surface-muted shrink-0"
          />
          <p className="text-body-sm font-medium text-light-on-surface-muted">
            Waiting for them to accept before you can split expenses here.
          </p>
        </Card>
      )}

      {isDirectDeclined && (
        <Card variant="subtle" padding="sm" className="flex items-center gap-2.5">
          <Icon
            name="close"
            size={16}
            className="text-light-on-surface-muted shrink-0"
          />
          <p className="text-body-sm font-medium text-light-on-surface-muted">
            This ledger is inactive — the invite to split expenses here was
            declined.
          </p>
        </Card>
      )}

      {/* Archived Read-Only Banner */}
      {isArchived && (
        <Card variant="subtle" padding="sm" className="flex items-center gap-2.5">
          <Icon
            name="archive"
            size={16}
            className="text-light-on-surface-muted shrink-0"
          />
          <p className="text-body-sm font-medium text-light-on-surface-muted">
            Archived · read-only
          </p>
        </Card>
      )}

      {/* Group Access / Invite / Error Banners */}
      {!hasWriteAccess && !hasGroupSecret && (
        <Card variant="subtle" padding="sm" className="flex items-start gap-2.5">
          <Icon
            name="lock"
            size={16}
            className="text-light-on-surface-muted shrink-0 mt-0.5"
          />
          <p className="text-body-sm text-light-on-surface-muted">
            {currentUserId && activeGroup.memberIds.includes(currentUserId)
              ? "View-only on this device. Approve it from your other device to add expenses."
              : "View-only. Ask a member for the invite link to join."}
          </p>
        </Card>
      )}

      {hasGroupSecret && !hasWriteAccess && (
        <Card
          variant="elevated"
          padding="md"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-body-sm text-light-on-surface">
            Join <strong className="font-semibold">{activeGroup.name}</strong>{" "}
            to add expenses.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onJoinGroup(activeGroup.id)}
          >
            Join Group
          </Button>
        </Card>
      )}

      {groupError && (
        <Card
          variant="coral"
          padding="sm"
          role="alert"
          className="flex items-start gap-2.5"
        >
          <Icon name="warning" size={16} className="shrink-0 mt-0.5" />
          <p className="text-body-sm font-medium">
            {groupError}
          </p>
        </Card>
      )}
    </>
  );
}
