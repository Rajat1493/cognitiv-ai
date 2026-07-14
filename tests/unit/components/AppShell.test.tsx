import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AppShell from '@/components/carbon/AppShell';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      appName: 'Platform UI',
      home: 'Home',
      dashboard: 'Dashboard',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/en',
}));

vi.mock('@/lib/navigation', () => ({
  useFilteredNavigation: () => [],
  useActiveNavItem: () => ({ parentId: null, childId: null }),
}));

describe('AppShell', () => {
  it('renders the header with app name', () => {
    render(
      <AppShell>
        <div>Test content</div>
      </AppShell>,
    );

    expect(screen.getByText('Platform UI')).toBeInTheDocument();
  });

  it('renders navigation links', () => {
    render(
      <AppShell>
        <div>Test content</div>
      </AppShell>,
    );

    expect(screen.getAllByText('Home').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThanOrEqual(1);
  });

  it('renders children content', () => {
    render(
      <AppShell>
        <div>Test content</div>
      </AppShell>,
    );

    expect(screen.getByText('Test content')).toBeInTheDocument();
  });
});
