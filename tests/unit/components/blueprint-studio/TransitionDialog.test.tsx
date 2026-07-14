import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransitionDialog from '@/app/[locale]/(auth)/blueprint-studio/components/TransitionDialog';

// Mutable state — tests can override individual fields before rendering
const mockBlueprintState = {
  blueprintId: 'bp-001' as string | null,
  version: 'v1.0' as string | null,
  blueprintName: 'Acme Blueprint' as string | null,
  status: BlueprintStatus.Draft as string | null,
};

const mockDispatch = vi.fn();

// Callbacks captured from child component mocks on each render
let capturedCancelFormOnChange:
  | ((data: { comments?: string }, isValid: boolean) => void)
  | undefined;
let capturedSubmitToReviewFormOnChange:
  | ((
      data: { reason?: string; reviewerIds: string[]; approverIds?: string[] },
      isValid: boolean,
    ) => void)
  | undefined;
let capturedElecSigOnChange: ((sig: { valid: boolean; verified: boolean }) => void) | undefined;

vi.mock('@/app/[locale]/(auth)/blueprint-studio/components/CancelForm', () => ({
  default: ({
    onChange,
  }: {
    onChange: (data: { comments?: string }, isValid: boolean) => void;
  }) => {
    capturedCancelFormOnChange = onChange;
    return null;
  },
}));

vi.mock('@/app/[locale]/(auth)/blueprint-studio/components/ElectronicSignature', () => {
  const { forwardRef, useImperativeHandle } = require('react');
  return {
    ElectronicSignatureRole: { Author: 'author' },
    default: forwardRef(
      (
        { onChange }: { onChange: (sig: { valid: boolean; verified: boolean }) => void },
        ref: React.ForwardedRef<{ verify: () => void }>,
      ) => {
        capturedElecSigOnChange = onChange;
        useImperativeHandle(ref, () => ({ verify: vi.fn() }));
        return null;
      },
    ),
  };
});

vi.mock('@/lib/auth', () => ({
  useAuth: () => ({
    user: { id: 'user-001', name: 'Test User', email: 'test@example.com', tenants: [] },
    currentRoles: [],
    currentTenant: null,
    isAuthenticated: true,
    isLoading: false,
  }),
}));

vi.mock('@/lib/store/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: { blueprintStudio: typeof mockBlueprintState }) => unknown) =>
    selector({ blueprintStudio: mockBlueprintState }),
}));

vi.mock('@/lib/api/blueprint', () => ({
  transitionBlueprint: vi.fn(),
}));

vi.mock('@/app/[locale]/(auth)/blueprint-studio/components/SubmitToReviewForm', () => ({
  default: ({
    onChange,
  }: {
    onChange: (
      data: { reason?: string; reviewerIds: string[]; approverIds?: string[] },
      isValid: boolean,
    ) => void;
  }) => {
    capturedSubmitToReviewFormOnChange = onChange;
    return null;
  },
}));

vi.mock('@/lib/store/slices/blueprintStudioSlice', () => ({
  updateBlueprintStatus: vi.fn((payload) => ({
    type: 'blueprintStudio/updateBlueprintStatus',
    payload,
  })),
}));

vi.mock('@/lib/util/date', () => ({
  getEffectiveDate: () => '2026-04-01',
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      'transitionTo.closeLabel': 'Close dialog',
      'transitionTo.bluePrintId': 'Blueprint ID:',
      'transitionTo.CANCELLED.modalLabel': 'Cancel Blueprint',
      'transitionTo.CANCELLED.modalHeading': 'Cancel Blueprint',
      'transitionTo.CANCELLED.submitError': 'Cancellation failed. Please try again.',
      'transitionTo.CANCELLED.secondaryButtonText': 'Go Back',
      'transitionTo.CANCELLED.primaryButtonText': 'Cancel Blueprint',
      'transitionTo.PENDING_REVIEW.modalLabel': 'Review Process',
      'transitionTo.PENDING_REVIEW.modalHeading': 'Submit for Review',
      'transitionTo.PENDING_REVIEW.submitError':
        'Failed to submit blueprint for review. Please try again.',
      'transitionTo.PENDING_REVIEW.secondaryButtonText': 'Cancel',
      'transitionTo.PENDING_REVIEW.primaryButtonText': 'Confirm',
      nodeTypeBlueprint: 'Blueprint',
      'domains.FORMS': 'Forms',
      'statuses.DRAFT': 'Draft',
      'statuses.CANCELLED': 'Canceled',
      'statuses.PENDING_REVIEW': 'Pending Review',
    };
    return map[key] ?? key;
  },
}));

import { transitionBlueprint } from '@/lib/api/blueprint';
import { BlueprintStatus } from '@/types/blueprint';
import { updateBlueprintStatus } from '@/lib/store/slices/blueprintStudioSlice';

const mockTransitionBlueprint = vi.mocked(transitionBlueprint);
const mockUpdateBlueprintStatus = vi.mocked(updateBlueprintStatus);

/** Puts the cancel form and signature into a valid (but unverified) state. */
function makeFormAndSignatureValid(comments = 'Valid cancellation reason (long enough)') {
  act(() => {
    capturedCancelFormOnChange?.({ comments }, true);
    capturedElecSigOnChange?.({ valid: true, verified: false });
  });
}

/** Puts the review form and signature into a valid (but unverified) state. */
function makeReviewFormAndSignatureValid() {
  act(() => {
    capturedSubmitToReviewFormOnChange?.(
      {
        reason: 'Sufficient reason for review',
        reviewerIds: ['reviewer-1'],
        approverIds: ['approver-1'],
      },
      true,
    );
    capturedElecSigOnChange?.({ valid: true, verified: false });
  });
}

/** Simulates the electronic signature verification completing successfully. */
function completeVerification() {
  act(() => {
    capturedElecSigOnChange?.({ valid: true, verified: true });
  });
}

describe('TransitionDialog', () => {
  let onClose: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    onClose = vi.fn();
    vi.clearAllMocks();
    capturedCancelFormOnChange = undefined;
    capturedSubmitToReviewFormOnChange = undefined;
    capturedElecSigOnChange = undefined;

    // Reset blueprint state to known defaults
    mockBlueprintState.blueprintId = 'bp-001';
    mockBlueprintState.version = '1.0';
    mockBlueprintState.blueprintName = 'Acme Blueprint';
    mockBlueprintState.status = BlueprintStatus.Draft;
  });

  describe('rendering', () => {
    it('displays blueprint metadata and renders ElectronicSignature without an error notification', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      expect(screen.getByText('Acme Blueprint')).toBeInTheDocument();
      expect(screen.getByText('Forms')).toBeInTheDocument();
      expect(screen.getByText('Blueprint')).toBeInTheDocument();
      expect(screen.getByText('v1.0')).toBeInTheDocument();
      expect(screen.getByText('STL-FRM-89723')).toBeInTheDocument();
      expect(screen.getByText('Draft')).toBeInTheDocument();
      expect(capturedElecSigOnChange).toBeDefined();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('displays the target state label', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      expect(screen.getByText('Canceled')).toBeInTheDocument();
    });

    it('renders CancelForm when target is Canceled', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      expect(capturedCancelFormOnChange).toBeDefined();
    });
  });

  describe('close behaviour', () => {
    it('calls onClose when the secondary button is clicked', async () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      await userEvent.click(screen.getByRole('button', { name: 'Go Back' }));

      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe('submit button state', () => {
    it('is disabled initially', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      expect(screen.getByRole('button', { name: 'Cancel Blueprint' })).toBeDisabled();
    });

    it('remains disabled when only the electronic signature is valid', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      act(() => {
        capturedElecSigOnChange?.({ valid: true, verified: false });
      });

      expect(screen.getByRole('button', { name: 'Cancel Blueprint' })).toBeDisabled();
    });

    it('remains disabled when only the cancel form is valid', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      act(() => {
        capturedCancelFormOnChange?.({ comments: 'Reason that is long enough here' }, true);
      });

      expect(screen.getByRole('button', { name: 'Cancel Blueprint' })).toBeDisabled();
    });

    it('becomes enabled when both form and electronic signature are valid', () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);

      makeFormAndSignatureValid();

      expect(screen.getByRole('button', { name: 'Cancel Blueprint' })).not.toBeDisabled();
    });
  });

  describe('submission', () => {
    it('calls transitionBlueprint with the correct payload', async () => {
      mockTransitionBlueprint.mockResolvedValue({ status: BlueprintStatus.Canceled });
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid('My cancellation reason text here');

      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));
      completeVerification();

      await waitFor(() =>
        expect(mockTransitionBlueprint).toHaveBeenCalledWith('bp-001', {
          fromState: BlueprintStatus.Draft,
          toState: BlueprintStatus.Canceled,
          effectiveDate: '2026-04-01',
          userId: '11000000-0000-0000-0000-000000000002',
          callerRole: 'AUTHOR',
          reason: 'My cancellation reason text here',
        }),
      );
    });

    it('calls onClose after a successful transition', async () => {
      mockTransitionBlueprint.mockResolvedValue({ status: BlueprintStatus.Canceled });
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));
      completeVerification();

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    });

    it('dispatches updateBlueprintStatus when transitioning to Canceled', async () => {
      mockTransitionBlueprint.mockResolvedValue({ status: BlueprintStatus.Canceled });
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));
      completeVerification();

      await waitFor(() =>
        expect(mockDispatch).toHaveBeenCalledWith(
          mockUpdateBlueprintStatus({
            targetStatus: BlueprintStatus.Canceled,
            lastModifiedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          }),
        ),
      );
    });

    it('shows an error notification when the transition fails', async () => {
      mockTransitionBlueprint.mockResolvedValue({ status: BlueprintStatus.Draft });
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));
      completeVerification();

      await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
      expect(onClose).not.toHaveBeenCalled();
    });

    it('shows an error notification when required blueprint fields are missing', async () => {
      mockBlueprintState.blueprintId = null;
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));
      completeVerification();

      await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
      expect(mockTransitionBlueprint).not.toHaveBeenCalled();
    });

    it('does not submit and re-enables the button when electronic signature verification fails', async () => {
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));

      // Verification comes back negative — isSubmitting resets, API must not be called
      act(() => {
        capturedElecSigOnChange?.({ valid: true, verified: false });
      });

      expect(mockTransitionBlueprint).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Cancel Blueprint' })).not.toBeDisabled();
    });

    it('clears the error notification when the user retries the submission', async () => {
      mockTransitionBlueprint
        .mockResolvedValueOnce({ status: BlueprintStatus.Draft })
        .mockReturnValue(new Promise(() => {})); // second call never resolves
      render(<TransitionDialog target={BlueprintStatus.Canceled} onClose={onClose} />);
      makeFormAndSignatureValid();

      // First (failing) submit
      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));
      completeVerification();
      await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());

      // Second click clears the error immediately (setSubmitError(false) is synchronous)
      await userEvent.click(screen.getByRole('button', { name: 'Cancel Blueprint' }));

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('PendingReview transition', () => {
    it('renders SubmitToReviewForm and not CancelForm', () => {
      render(<TransitionDialog target={BlueprintStatus.PendingReview} onClose={onClose} />);

      expect(capturedSubmitToReviewFormOnChange).toBeDefined();
      expect(capturedCancelFormOnChange).toBeUndefined();
    });

    it('calls transitionBlueprint with reviewerIds, approverIds and reason', async () => {
      mockTransitionBlueprint.mockResolvedValue({ status: BlueprintStatus.PendingReview });
      render(<TransitionDialog target={BlueprintStatus.PendingReview} onClose={onClose} />);
      makeReviewFormAndSignatureValid();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
      completeVerification();

      await waitFor(() =>
        expect(mockTransitionBlueprint).toHaveBeenCalledWith('bp-001', {
          fromState: BlueprintStatus.Draft,
          toState: BlueprintStatus.PendingReview,
          effectiveDate: '2026-04-01',
          userId: '11000000-0000-0000-0000-000000000002',
          callerRole: 'AUTHOR',
          reason: 'Sufficient reason for review',
          reviewerIds: ['reviewer-1'],
          approverIds: ['approver-1'],
        }),
      );
    });
  });
});
