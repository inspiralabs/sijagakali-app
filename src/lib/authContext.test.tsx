import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { vi, describe, it, expect, afterEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  adminRow: { current: null as { id: string } | null },
  resolveRow: { current: null as null | (() => void) },
  from: vi.fn(),
}));

vi.mock('./sijagakaliEnv', () => ({ isSupabaseConfigured: () => true }));
vi.mock('./supabase', () => ({
  getSupabase: () => ({
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'u1' }, access_token: 't' } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
    from: (table: string) => {
      mocks.from(table);
      const q = {
        select: () => q,
        eq: (col: string, val: string) => {
          mocks.from(`${col}=${val}`);
          return q;
        },
        maybeSingle: () =>
          new Promise((resolve) => {
            mocks.resolveRow.current = () => resolve({ data: mocks.adminRow.current, error: null });
          }),
      };
      return q;
    },
  }),
}));

import { AuthProvider, useAuth } from './authContext';

function Probe() {
  const { role, loading, isLoggedIn } = useAuth();
  return <p>{loading ? 'loading' : `${role}:${isLoggedIn}`}</p>;
}

afterEach(cleanup);

describe('role from the admins row', () => {
  it('is admin only when the own admins row is readable, and stays loading until then', async () => {
    mocks.adminRow.current = { id: 'u1' };
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(mocks.resolveRow.current).not.toBeNull());
    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(mocks.from).toHaveBeenCalledWith('admins');
    expect(mocks.from).toHaveBeenCalledWith('id=u1');
    mocks.resolveRow.current!();
    expect(await screen.findByText('admin:true')).toBeInTheDocument();
  });

  it('is public when the session has no admins row', async () => {
    mocks.adminRow.current = null;
    mocks.resolveRow.current = null;
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(mocks.resolveRow.current).not.toBeNull());
    mocks.resolveRow.current!();
    expect(await screen.findByText('public:false')).toBeInTheDocument();
  });
});
