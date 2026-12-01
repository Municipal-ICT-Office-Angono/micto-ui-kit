import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  ApprovalWorkflowActions,
  ApprovalWorkflowBuilder,
  applyApprovalAction,
  canTakeAction,
  createWorkflowInstance,
  type WorkflowDefinition,
} from "@/components/micto/approval-workflow";

const baseDefinition: WorkflowDefinition = {
  title: "Voucher Approval",
  steps: [
    {
      id: "step-1",
      title: "Budget Check",
      rule: "all",
      approvers: [{ id: "u1", name: "Officer One" }],
    },
    {
      id: "step-2",
      title: "Final Sign-Off",
      rule: "all",
      approvers: [{ id: "u2", name: "Mayor" }],
    },
  ],
};

describe("ApprovalWorkflow", () => {
  it("advances steps on approval and does not mutate definition on delegate", () => {
    const initial = createWorkflowInstance(baseDefinition);
    const delegated = applyApprovalAction(baseDefinition, initial, {
      stepId: "step-1",
      approverId: "u1",
      decision: "delegate",
      delegatedTo: { id: "u3", name: "Delegate Officer" },
    });

    expect(baseDefinition.steps[0]?.approvers).toHaveLength(1);
    expect(
      canTakeAction(baseDefinition, delegated, "u3", "approve"),
    ).toBe(true);

    const afterStep1 = applyApprovalAction(baseDefinition, delegated, {
      stepId: "step-1",
      approverId: "u3",
      decision: "approve",
    });
    expect(afterStep1.currentStepIndex).toBe(1);
    expect(afterStep1.status).toBe("in_progress");

    const finalState = applyApprovalAction(baseDefinition, afterStep1, {
      stepId: "step-2",
      approverId: "u2",
      decision: "approve",
    });
    expect(finalState.status).toBe("approved");
  });

  it("renders builder fields with accessible labels and allows adding steps", async () => {
    const user = userEvent.setup();
    render(<ApprovalWorkflowBuilder />);

    expect(screen.getByLabelText("Workflow Title")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add Step" }));

    expect(screen.getByText("Step 2")).toBeInTheDocument();
  });

  it("disables action buttons for unauthorized approvers", () => {
    const instance = createWorkflowInstance(baseDefinition);
    render(
      <ApprovalWorkflowActions
        definition={baseDefinition}
        instance={instance}
        approverId="other-user"
        onAction={() => {}}
      />,
    );

    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
  });
});
