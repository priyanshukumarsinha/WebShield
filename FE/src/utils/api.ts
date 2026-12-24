import type { ScanResult } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const ask = async (address: string, method = 'GET') => {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${address}`, { method });
  } catch {
    throw new Error('The scanner could not be reached. Please try again later.');
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.error?.message || 'The request did not finish');
  return body;
};

export const scanSite = (domain: string): Promise<ScanResult> =>
  ask(`/score?domain=${encodeURIComponent(domain)}`);

export const openReport = (id: string): Promise<ScanResult> => ask(`/reports/${encodeURIComponent(id)}`);

// Saves the scan on the server for 30 days and gives the address of its report
export const shareReport = async (id: string): Promise<string> => {
  await ask(`/reports/${encodeURIComponent(id)}`, 'POST');
  return `${window.location.origin}${window.location.pathname}?report=${id}`;
};
