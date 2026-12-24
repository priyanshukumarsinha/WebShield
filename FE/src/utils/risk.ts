import type { ScanResult } from '../types';

export interface Risk {
  label: string;
  advice: string;
}

// What the score means for someone deciding whether to open a link
export const riskOf = ({ maliciousScore, notChecked }: Pick<ScanResult, 'maliciousScore' | 'notChecked'>): Risk => {
  if (maliciousScore > 75) {
    return { label: 'Critical Risk', advice: 'Do not open this site, and do not type anything into it.' };
  }
  if (maliciousScore > 50) {
    return { label: 'High Risk', advice: 'Stay away unless you are certain who runs it. Never enter a password or card number.' };
  }
  if (maliciousScore > 25) {
    return { label: 'Medium Risk', advice: 'Be careful. Read the reasons below, and reach the site from an address you already trust.' };
  }
  if ((notChecked ?? []).length > 5) {
    return { label: 'Not enough information', advice: 'Too few checks could run to say anything about this site.' };
  }
  return {
    label: 'Low Risk',
    advice: 'No strong warning signs were found. New scams can look like this too, so check the address before you type a password.'
  };
};
