export const spendBands = {
  'under-500': 'Under $500',
  '500-2k': '$500–$1,999',
  '2k-10k': '$2,000–$9,999',
  '10k-plus': '$10,000+',
} as const;

export type LeadIntent = 'report' | 'alerts' | 'call';
