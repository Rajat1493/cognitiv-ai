import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CancelForm from '@/app/[locale]/(auth)/blueprint-studio/components/CancelForm';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      'cancelForm.headline': 'Cancel the process',
      'cancelForm.label': 'Comments',
      'cancelForm.placeholder': 'Please provide a reason for cancellation...',
      'cancelForm.validation': 'Comments must be at least 20 characters',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('./CancelForm.module.scss', () => ({ default: {} }));

describe('CancelForm', () => {
  let onChange: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onChange = vi.fn();
  });

  it('renders headline, label, and placeholder', () => {
    render(<CancelForm onChange={onChange} />);
    expect(screen.getByText('Cancel the process')).toBeInTheDocument();
    expect(screen.getByLabelText('Comments')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Please provide a reason for cancellation...'),
    ).toBeInTheDocument();
  });

  it('calls onChange with value and validity on input change', async () => {
    render(<CancelForm onChange={onChange} />);
    const textarea = screen.getByLabelText('Comments');
    await userEvent.type(textarea, 'Short reason');
    expect(onChange).toHaveBeenLastCalledWith({ comments: 'Short reason' }, false);

    await userEvent.clear(textarea);
    await userEvent.type(textarea, 'This is a sufficiently long cancellation reason.');
    expect(onChange).toHaveBeenLastCalledWith(
      { comments: 'This is a sufficiently long cancellation reason.' },
      true,
    );
  });

  it('shows validation error only after blur if input is invalid', async () => {
    render(<CancelForm onChange={onChange} />);
    const textarea = screen.getByLabelText('Comments');
    await userEvent.type(textarea, 'Too short');
    expect(screen.queryByText('Comments must be at least 20 characters')).not.toBeInTheDocument();

    await userEvent.tab(); // blur textarea
    expect(screen.getByText('Comments must be at least 20 characters')).toBeInTheDocument();
  });

  it('does not show validation error if input is valid after blur', async () => {
    render(<CancelForm onChange={onChange} />);
    const textarea = screen.getByLabelText('Comments');
    await userEvent.type(textarea, 'This is a valid cancellation reason.');
    await userEvent.tab();
    expect(screen.queryByText('Comments must be at least 20 characters')).not.toBeInTheDocument();
  });

  it('updates validity when input changes from valid to invalid and vice versa', async () => {
    render(<CancelForm onChange={onChange} />);
    const textarea = screen.getByLabelText('Comments');
    await userEvent.type(textarea, 'This is a valid cancellation reason.');
    await userEvent.tab();
    expect(screen.queryByText('Comments must be at least 20 characters')).not.toBeInTheDocument();

    await userEvent.clear(textarea);
    await userEvent.type(textarea, 'short');
    await userEvent.tab();
    expect(screen.getByText('Comments must be at least 20 characters')).toBeInTheDocument();
  });
});
