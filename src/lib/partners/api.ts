import { call } from '../recording/api';

export type Partner = {
  id: string;
  name: string;
  domains: string[];
  device_id: string;
  code: string;
  max_watch_min: number | null;
  expires_at: string | null;
  revoked_at: string | null;
  play_count: number;
  last_used_at: string | null;
  created_at: string;
  embed_url: string;
  active: boolean;
};

export type PartnerInput = {
  name: string;
  domains: string[];
  device_id: string;
  max_watch_min: number | null;
  expires_at: string | null;
};

export const listPartners = (token: string) => call<{ partners: Partner[] }>(token, '/api/partners');

export const createPartner = (token: string, body: PartnerInput) =>
  call<{ partner: Partner }>(token, '/api/partners', { method: 'POST', body });

export const updatePartner = (token: string, id: string, body: Partial<PartnerInput> & { revoked?: boolean }) =>
  call<{ partner: Partner }>(token, `/api/partners/${encodeURIComponent(id)}`, { method: 'PATCH', body });

export const deletePartner = (token: string, id: string) =>
  call<{ ok: boolean }>(token, `/api/partners/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const embedSnippet = (embedUrl: string) =>
  `<iframe src="${embedUrl}" width="640" height="360" style="border:0" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
