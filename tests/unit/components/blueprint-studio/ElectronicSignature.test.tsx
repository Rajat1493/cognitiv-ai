import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ElectronicSignature, {
  ElectronicSignatureRole,
  type ElectronicSignatureHandle,
  type ElectronicSignatureType,
} from '@/app/[locale]/(auth)/blueprint-studio/components/ElectronicSignature';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      'electronicSignature.title': 'Electronic Signature',
      'electronicSignature.roles.author': 'Author',
      'electronicSignature.usernameLabel': 'Username',
      'electronicSignature.usernamePlaceholder': 'Enter your username',
      'electronicSignature.usernameError': 'Username is required',
      'electronicSignature.passwordLabel': 'Password',
      'electronicSignature.passwordPlaceholder': 'Enter your password to authenticate...',
      'electronicSignature.passwordError': 'Password is required',
      'electronicSignature.showPasswordLabel': 'Show password',
      'electronicSignature.hidePasswordLabel': 'Hide password',
      'electronicSignature.verificationFailed':
        'Electronic signature verification failed. Please try again.',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('@/lib/api/electronicSignature', () => ({
  validatePasswordElectronicSignature: vi.fn(),
}));

vi.mock('./ElectronicSignature.module.scss', () => ({ default: {} }));

import { validatePasswordElectronicSignature } from '@/lib/api/electronicSignature';

const mockValidate = vi.mocked(validatePasswordElectronicSignature);

function renderComponent(
  props: Partial<{
    role: ElectronicSignatureRole;
    onChange: (sig: ElectronicSignatureType) => void;
  }> = {},
) {
  const ref = createRef<ElectronicSignatureHandle>();
  const onChange = props.onChange ?? vi.fn();
  render(
    <ElectronicSignature
      ref={ref}
      role={props.role ?? ElectronicSignatureRole.Author}
      onChange={onChange}
    />,
  );
  return { onChange, ref };
}

describe('ElectronicSignature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('renders the title, credential inputs, and no error notification by default', () => {
      renderComponent();
      expect(screen.getByText(/Electronic Signature/)).toBeInTheDocument();
      expect(screen.getByText(/Author/)).toBeInTheDocument();
      expect(screen.getByLabelText('Username')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(
        screen.queryByText('Electronic signature verification failed. Please try again.'),
      ).not.toBeInTheDocument();
    });
  });

  describe('credential input', () => {
    it('calls onChange with valid=true when both fields are filled', async () => {
      const onChange = vi.fn();
      renderComponent({ onChange });

      await userEvent.type(screen.getByLabelText('Username'), 'admin');
      await userEvent.type(screen.getByLabelText('Password'), 'password');

      const lastCall: ElectronicSignatureType = onChange.mock.calls.at(-1)?.[0];
      expect(lastCall.valid).toBe(true);
      expect(lastCall.verified).toBe(false);
    });

    it('calls onChange with valid=false when only username is filled', async () => {
      const onChange = vi.fn();
      renderComponent({ onChange });

      await userEvent.type(screen.getByLabelText('Username'), 'admin');

      const lastCall: ElectronicSignatureType = onChange.mock.calls.at(-1)?.[0];
      expect(lastCall.valid).toBe(false);
    });

    it('resets verified to false when credentials change after a successful verification', async () => {
      mockValidate.mockResolvedValue({ success: true });
      const onChange = vi.fn();
      const ref = createRef<ElectronicSignatureHandle>();
      render(
        <ElectronicSignature ref={ref} role={ElectronicSignatureRole.Author} onChange={onChange} />,
      );

      await userEvent.type(screen.getByLabelText('Username'), 'admin');
      await userEvent.type(screen.getByLabelText('Password'), 'password');

      // trigger verification imperatively
      act(() => {
        ref.current!.verify();
      });

      await waitFor(() => {
        const calls = onChange.mock.calls.map((c) => c[0] as ElectronicSignatureType);
        expect(calls.some((c) => c.verified === true)).toBe(true);
      });

      // type again — verified must reset
      await userEvent.type(screen.getByLabelText('Username'), 'x');
      const lastCall: ElectronicSignatureType = onChange.mock.calls.at(-1)?.[0];
      expect(lastCall.verified).toBe(false);
    });

    it('shows validation errors for username and password after blur with empty values', async () => {
      renderComponent();

      await userEvent.click(screen.getByLabelText('Username'));
      await userEvent.tab();
      expect(screen.getByText('Username is required')).toBeInTheDocument();

      await userEvent.click(screen.getByLabelText('Password'));
      await userEvent.tab();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  describe('verification', () => {
    it('calls validatePasswordElectronicSignature when verify() is called and credentials are valid', async () => {
      mockValidate.mockResolvedValue({ success: true });
      const onChange = vi.fn();
      const ref = createRef<ElectronicSignatureHandle>();

      render(
        <ElectronicSignature ref={ref} role={ElectronicSignatureRole.Author} onChange={onChange} />,
      );

      await userEvent.type(screen.getByLabelText('Username'), 'admin');
      await userEvent.type(screen.getByLabelText('Password'), 'password');

      act(() => {
        ref.current!.verify();
      });

      await waitFor(() => {
        expect(mockValidate).toHaveBeenCalledWith({ username: 'admin', password: 'password' });
      });
    });

    it('calls onChange with verified=true on successful verification', async () => {
      mockValidate.mockResolvedValue({ success: true });
      const onChange = vi.fn();
      const ref = createRef<ElectronicSignatureHandle>();

      render(
        <ElectronicSignature ref={ref} role={ElectronicSignatureRole.Author} onChange={onChange} />,
      );

      await userEvent.type(screen.getByLabelText('Username'), 'admin');
      await userEvent.type(screen.getByLabelText('Password'), 'password');

      act(() => {
        ref.current!.verify();
      });

      await waitFor(() => {
        const calls = onChange.mock.calls.map((c) => c[0] as ElectronicSignatureType);
        expect(calls.some((c) => c.verified === true)).toBe(true);
      });
    });

    it('shows error notification and calls onChange with verified=false on failed verification', async () => {
      mockValidate.mockResolvedValue({ success: false });
      const onChange = vi.fn();
      const ref = createRef<ElectronicSignatureHandle>();

      render(
        <ElectronicSignature ref={ref} role={ElectronicSignatureRole.Author} onChange={onChange} />,
      );

      await userEvent.type(screen.getByLabelText('Username'), 'wrong');
      await userEvent.type(screen.getByLabelText('Password'), 'wrong');

      act(() => {
        ref.current!.verify();
      });

      await waitFor(() => {
        expect(
          screen.getByText('Electronic signature verification failed. Please try again.'),
        ).toBeInTheDocument();
        const calls = onChange.mock.calls.map((c) => c[0] as ElectronicSignatureType);
        expect(calls.some((c) => c.verified === false && c.valid)).toBe(true);
      });
    });

    it('does not call validatePasswordElectronicSignature when credentials are invalid', async () => {
      mockValidate.mockResolvedValue({ success: true });
      const ref = createRef<ElectronicSignatureHandle>();

      render(
        <ElectronicSignature ref={ref} role={ElectronicSignatureRole.Author} onChange={vi.fn()} />,
      );

      // leave fields empty and call verify directly
      act(() => {
        ref.current!.verify();
      });

      // wait a tick to be sure
      await new Promise((r) => setTimeout(r, 50));
      expect(mockValidate).not.toHaveBeenCalled();
    });
  });
  describe('mountedRef cleanup', () => {
    it('does not update state after unmount during async verification', async () => {
      mockValidate.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve({ success: true }), 50);
          }),
      );
      const onChange = vi.fn();
      const ref = createRef<ElectronicSignatureHandle>();
      const { unmount } = render(
        <ElectronicSignature ref={ref} role={ElectronicSignatureRole.Author} onChange={onChange} />,
      );

      await userEvent.type(screen.getByLabelText('Username'), 'admin');
      await userEvent.type(screen.getByLabelText('Password'), 'password');

      act(() => {
        ref.current!.verify();
      });

      // Unmount before the promise resolves
      unmount();

      // Wait for the async call to finish
      await new Promise((r) => setTimeout(r, 60));

      // Should not throw or call onChange again after unmount
      expect(mockValidate).toHaveBeenCalled();
      // No additional onChange after unmount
      // (last call should be before unmount, with verified: false)
      const calls = onChange.mock.calls.map((c) => c[0] as ElectronicSignatureType);
      expect(calls.some((c) => c.verified === true)).toBe(false);
    });
  });
});
