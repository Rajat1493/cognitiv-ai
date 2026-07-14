import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SubmitToReviewForm from '@/app/[locale]/(auth)/blueprint-studio/components/SubmitToReviewForm';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      'submitFormReviewForm.workflowType': 'Workflow Type',
      'submitFormReviewForm.blueprintDefault': 'Blueprint default',
      'submitFormReviewForm.signatures.1': '1 Signature',
      'submitFormReviewForm.signatures.2': '2 Signatures',
      'submitFormReviewForm.signatures.3': '3 Signatures',
      'submitFormReviewForm.workflows.1': 'Review Sign-off',
      'submitFormReviewForm.workflows.2': 'Reviewer and Approver',
      'submitFormReviewForm.workflows.3': 'Reviewers and Approver',
      'submitFormReviewForm.filters': 'Filters',
      'submitFormReviewForm.filterTags.All': 'All',
      'submitFormReviewForm.filterTags.Reviewer': 'Reviewer',
      'submitFormReviewForm.filterTags.Approver': 'Approver',
      'submitFormReviewForm.search.label': 'Search',
      'submitFormReviewForm.search.placeholder': 'Search Reviewer and Approver',
      'submitFormReviewForm.search.clear': 'Clear search input',
      'submitFormReviewForm.roles.Reviewer': 'Reviewer',
      'submitFormReviewForm.roles.Approver': 'Approver',
      'submitFormReviewForm.noResults': 'No users found matching the current filters and search.',
      'submitFormReviewForm.loadingUsers': 'Loading reviewers and approvers...',
      'submitFormReviewForm.reasonInput.label': 'Reason for Changing the Workflow',
      'submitFormReviewForm.reasonInput.placeholder': 'Add reason...',
      'submitFormReviewForm.reasonInput.validation': 'Minimum 20 characters required',
      'submitFormReviewForm.fetchError':
        'Failed to load reviewers and approvers. Please try again.',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('@/lib/api/users', () => ({
  getReviewersAndApprovers: vi.fn(),
}));

vi.mock('@/lib/store/hooks', () => ({
  useAppSelector: vi.fn(),
}));

vi.mock('./SubmitToReviewForm.module.scss', () => ({ default: {} }));

import { getReviewersAndApprovers } from '@/lib/api/users';
import { useAppSelector } from '@/lib/store/hooks';

const mockGetReviewersAndApprovers = vi.mocked(getReviewersAndApprovers);
const mockUseAppSelector = vi.mocked(useAppSelector);

const MOCK_USERS = [
  { id: 'r1', name: 'Alice Johnson', role: 'Reviewer', jobTitle: 'Bioinformatics Scientist' },
  { id: 'r2', name: 'Clara Becker', role: 'Reviewer', jobTitle: 'QA Scientist' },
  { id: 'a1', name: 'Bob Smith', role: 'Approver', jobTitle: 'Principal Investigator' },
];

function renderComponent(onChange = vi.fn()) {
  return { onChange, ...render(<SubmitToReviewForm onChange={onChange} />) };
}

describe('SubmitToReviewForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: workflow 2 (1 reviewer, 1 approver), blueprintId set
    mockUseAppSelector.mockImplementation((selector) =>
      selector({
        blueprintStudio: { blueprintId: 'bp-001' },
      } as never),
    );
    mockGetReviewersAndApprovers.mockResolvedValue({ users: MOCK_USERS });
  });

  describe('initial render', () => {
    it('shows the workflow selector, filter bar, search, and loading state before users load', () => {
      mockGetReviewersAndApprovers.mockReturnValue(new Promise(() => {})); // never resolves
      renderComponent();

      expect(screen.getByText('Workflow Type')).toBeInTheDocument();
      expect(screen.getByText('Review Sign-off')).toBeInTheDocument();
      expect(screen.getByText('Reviewer and Approver')).toBeInTheDocument();
      expect(screen.getByText('Reviewers and Approver')).toBeInTheDocument();
      expect(screen.getByLabelText('Search')).toBeInTheDocument();
      expect(screen.getAllByText('Loading reviewers and approvers...').length).toBeGreaterThan(0);
    });

    it('displays users and hides loading indicator once users are fetched', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      expect(screen.getByText('Clara Becker')).toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
      expect(screen.queryByText('Loading reviewers and approvers...')).not.toBeInTheDocument();
    });

    it('calls onChange with the initial empty-selection invalid state', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      // The effect fires immediately on mount with workflow 2 (1 reviewer, 1 approver required)
      expect(onChange).toHaveBeenCalledWith({ reviewerIds: [], approverIds: [] }, false);
    });

    it('does not fetch users when blueprintId is missing and shows an error with disabled controls', async () => {
      mockUseAppSelector.mockImplementation((selector) =>
        selector({ blueprintStudio: { blueprintId: null } } as never),
      );
      renderComponent();

      expect(mockGetReviewersAndApprovers).not.toHaveBeenCalled();

      await waitFor(() =>
        expect(
          screen.getByText('Failed to load reviewers and approvers. Please try again.'),
        ).toBeInTheDocument(),
      );

      expect(screen.getByRole('button', { name: 'All' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Reviewer' })).toBeDisabled();
      expect(screen.getByLabelText('Search')).toBeDisabled();
    });
  });

  describe('workflow selection', () => {
    it('workflow 2 is selected by default and shows the blueprint default label', async () => {
      renderComponent();

      // Default workflow is id=2, so the badge shows "2 Signatures"
      expect(screen.getByText('Blueprint default: 2 Signatures')).toBeInTheDocument();
    });

    it('calls onChange as valid when workflow 1 is selected, one reviewer is chosen, and a reason is provided', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());

      await userEvent.click(screen.getByText('Review Sign-off'));
      await userEvent.click(screen.getByText('Alice Johnson'));
      await userEvent.type(
        screen.getByLabelText('Reason for Changing the Workflow'),
        'This is a sufficiently long reason.',
      );

      expect(onChange).toHaveBeenLastCalledWith(
        { reviewerIds: ['r1'], reason: 'This is a sufficiently long reason.' },
        true,
      );
    });

    it('hides the Approver filter tag and approver users when workflow 1 (no approvers) is selected', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());

      await userEvent.click(screen.getByText('Review Sign-off'));

      // Approver filter should be disabled; Bob Smith (Approver) should not be visible
      expect(screen.getByText('Approver').closest('button')).toBeDisabled();
      expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument();
    });

    it('shows a reason textarea when a non-default workflow is selected', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());

      expect(screen.queryByLabelText('Reason for Changing the Workflow')).not.toBeInTheDocument();

      await userEvent.click(screen.getByText('Review Sign-off'));

      expect(screen.getByLabelText('Reason for Changing the Workflow')).toBeInTheDocument();
    });

    it('trims reviewer selection to the new limit when switching to a workflow with fewer slots', async () => {
      // Start with workflow 3 (2 reviewers), select both, then switch to workflow 2 (1 reviewer)
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());

      await userEvent.click(screen.getByText('Reviewers and Approver'));
      await userEvent.click(screen.getByText('Alice Johnson'));
      await userEvent.click(screen.getByText('Clara Becker'));

      // Switch back to workflow 2 — should keep only the first reviewer
      await userEvent.click(screen.getByText('Reviewer and Approver'));

      const lastCall = onChange.mock.calls.at(-1);
      expect(lastCall?.[0].reviewerIds).toHaveLength(1);
    });
  });

  describe('user selection', () => {
    it('marks a reviewer as selected when clicked and calls onChange', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Alice Johnson'));

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ reviewerIds: ['r1'] }),
        expect.any(Boolean),
      );
    });

    it('deselects a user when clicked again', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Alice Johnson'));
      await userEvent.click(screen.getByText('Alice Johnson'));

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ reviewerIds: [] }),
        false,
      );
    });

    it('replaces the oldest selection when the reviewer slot is full and a new user is clicked', async () => {
      // Workflow 2 has 1 reviewer slot — selecting a second reviewer should replace the first
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Alice Johnson'));
      await userEvent.click(screen.getByText('Clara Becker'));

      const lastCall = onChange.mock.calls.at(-1);
      expect(lastCall?.[0].reviewerIds).toEqual(['r2']);
    });

    it('calls onChange with valid=true only when all required slots are filled (workflow 2)', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());

      // Select reviewer → still missing approver
      await userEvent.click(screen.getByText('Alice Johnson'));
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ reviewerIds: ['r1'], approverIds: [] }),
        false,
      );

      // Select approver → all slots filled
      await userEvent.click(screen.getByText('Bob Smith'));
      expect(onChange).toHaveBeenLastCalledWith({ reviewerIds: ['r1'], approverIds: ['a1'] }, true);
    });
  });

  describe('filtering and search', () => {
    it('shows only reviewers when the Reviewer filter tag is active', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByRole('button', { name: 'Reviewer' }));

      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText('Clara Becker')).toBeInTheDocument();
      expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument();
    });

    it('shows only approvers when the Approver filter tag is active', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByRole('button', { name: 'Approver' }));

      expect(screen.queryByText('Alice Johnson')).not.toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });

    it('filters users by name when the search term has 2 or more characters', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.type(screen.getByLabelText('Search'), 'al');

      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.queryByText('Clara Becker')).not.toBeInTheDocument();
      expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument();
    });

    it('shows all users when search term is shorter than 2 characters', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.type(screen.getByLabelText('Search'), 'a');

      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText('Clara Becker')).toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });

    it('shows an empty state message when no users match the search', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.type(screen.getByLabelText('Search'), 'zzznomatch');

      expect(
        screen.getByText('No users found matching the current filters and search.'),
      ).toBeInTheDocument();
    });
  });

  describe('reason textarea (non-default workflow)', () => {
    it('shows validation error when reason has fewer than 20 characters after blur', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Review Sign-off'));

      const textarea = screen.getByLabelText('Reason for Changing the Workflow');
      await userEvent.type(textarea, 'Too short');
      await userEvent.tab();

      expect(screen.getByText('Minimum 20 characters required')).toBeInTheDocument();
    });

    it('does not show a validation error when the reason meets the minimum length', async () => {
      renderComponent();

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Review Sign-off'));

      const textarea = screen.getByLabelText('Reason for Changing the Workflow');
      await userEvent.type(textarea, 'This reason is long enough to pass validation.');
      await userEvent.tab();

      expect(screen.queryByText('Minimum 20 characters required')).not.toBeInTheDocument();
    });

    it('reports invalid when reason is present but too short', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Review Sign-off'));
      await userEvent.click(screen.getByText('Alice Johnson'));
      await userEvent.type(screen.getByLabelText('Reason for Changing the Workflow'), 'short');

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ reason: 'short' }),
        false,
      );
    });

    it('reports valid when reason meets the minimum length and reviewer slot is filled (workflow 1)', async () => {
      const onChange = vi.fn();
      renderComponent(onChange);

      await waitFor(() => expect(screen.getByText('Alice Johnson')).toBeInTheDocument());
      await userEvent.click(screen.getByText('Review Sign-off'));
      await userEvent.click(screen.getByText('Alice Johnson'));
      await userEvent.type(
        screen.getByLabelText('Reason for Changing the Workflow'),
        'This is a sufficiently long reason.',
      );

      expect(onChange).toHaveBeenLastCalledWith(
        { reviewerIds: ['r1'], reason: 'This is a sufficiently long reason.' },
        true,
      );
    });
  });

  describe('fetch error handling', () => {
    it('shows an error notification, disables controls, and hides users when the API call fails', async () => {
      mockGetReviewersAndApprovers.mockRejectedValue(new Error('Network error'));
      renderComponent();

      await waitFor(() =>
        expect(
          screen.getByText('Failed to load reviewers and approvers. Please try again.'),
        ).toBeInTheDocument(),
      );

      expect(screen.getByRole('button', { name: 'All' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Reviewer' })).toBeDisabled();
      expect(screen.getByLabelText('Search')).toBeDisabled();
      expect(screen.queryByText('Alice Johnson')).not.toBeInTheDocument();
      expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument();
    });
  });
});
