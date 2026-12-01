import { COMPANY_EARNINGS, CompanyEarnings } from './company-earnings.data';
import { MARKET_LEADERS_EARNINGS } from './company-earnings-leaders.data';

/** Every company on the Company earnings tab, in display order. */
export const ALL_COMPANY_EARNINGS: CompanyEarnings[] = [...COMPANY_EARNINGS, ...MARKET_LEADERS_EARNINGS];

export function findCompany(slug: string | null): CompanyEarnings | undefined {
  return ALL_COMPANY_EARNINGS.find((c) => c.slug === (slug ?? '').toLowerCase());
}
