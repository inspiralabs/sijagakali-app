import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, afterEach } from 'vitest';

vi.mock('@/lib/authContext', () => ({ useAuth: () => ({ login: vi.fn() }) }));
vi.mock('@/lib/sijagakaliEnv', () => ({ isSupabaseConfigured: () => false }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => null }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import Login from './Login';
import ForgotPassword from './ForgotPassword';

afterEach(cleanup);

describe('login screens', () => {
  it.each([['Login', Login], ['ForgotPassword', ForgotPassword]])('%s does not reveal the default admin email', (_n, Page) => {
    const { container } = render(<MemoryRouter><Page /></MemoryRouter>);
    expect(container.innerHTML).not.toMatch(/admin@sijagakali/i);
    expect(container.querySelector('input[type="email"]')?.getAttribute('placeholder')).toBe('email@contoh.id');
  });
});
