/**
 * Plain-language company profiles for the Company earnings detail page.
 * Facts (founded, headquarters, chief executive, employees, sector) come from Robinhood's company profile feed,
 * pulled Nov 30, 2026. The summaries are written from that feed's business description. Employee counts and
 * chief executives change, so treat them as a snapshot. Informational only.
 */
export interface CompanyProfileLink {
  label: string;
  url: string;
}

export interface CompanyProfile {
  slug: string;
  /** What the company does, in a few plain sentences. */
  about: string;
  /** How it makes money, as short points. */
  makes: string[];
  founded: number;
  headquarters: string;
  ceo: string;
  employees: number;
  sector: string;
  industry: string;
  /** Open, non-commercial places to read more. */
  links: CompanyProfileLink[];
}

export const PROFILES_PULLED_ON = 'Nov 30, 2026';

const edgar = (ticker: string): CompanyProfileLink => ({
  label: 'SEC filings (EDGAR)',
  url: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${ticker}&type=10-K&dateb=&owner=include&count=10`,
});

const wiki = (page: string): CompanyProfileLink => ({
  label: 'Wikipedia',
  url: `https://en.wikipedia.org/wiki/${page}`,
});

export const COMPANY_PROFILES: CompanyProfile[] = [
  {
    slug: 'avgo',
    about:
      'Broadcom designs and sells semiconductors and infrastructure software. Its chips connect and move data inside data centers, phones and networks, and its software runs mainframes, security and storage networking for large companies.',
    makes: ['Semiconductor Solutions: chips and licensed chip designs', 'Infrastructure Software: mainframe, distributed, cyber security and fibre channel storage software'],
    founded: 1961,
    headquarters: 'Palo Alto, California',
    ceo: 'Hock E. Tan',
    employees: 33000,
    sector: 'Electronic Technology',
    industry: 'Semiconductors',
    links: [wiki('Broadcom_Inc.'), edgar('AVGO')],
  },
  {
    slug: 'hood',
    about:
      'Robinhood runs a retail investing app. Customers trade U.S. listed stocks, ETFs, options and crypto, and the company also offers cash management and debit card services.',
    makes: ['Retail brokerage trading, including options and crypto', 'Cash management and debit card services'],
    founded: 2013,
    headquarters: 'Menlo Park, California',
    ceo: 'Vladimir Tenev',
    employees: 2900,
    sector: 'Finance',
    industry: 'Investment Banks/Brokers',
    links: [wiki('Robinhood_Markets'), edgar('HOOD')],
  },
  {
    slug: 'mrvl',
    about:
      'Marvell designs integrated circuits for data infrastructure: data processing units, networking and optical chips, storage controllers, security products and custom chips for large customers.',
    makes: ['Data center and optical networking chips', 'Storage controllers, ethernet switches and custom ASICs', 'Automotive and government solutions'],
    founded: 1995,
    headquarters: 'Wilmington, Delaware',
    ceo: 'Matthew J. Murphy',
    employees: 7480,
    sector: 'Electronic Technology',
    industry: 'Semiconductors',
    links: [wiki('Marvell_Technology'), edgar('MRVL')],
  },
  {
    slug: 'mrna',
    about:
      'Moderna develops medicines built on messenger RNA (mRNA), which tells the body\'s cells how to make a protein. Its work covers vaccines, cancer vaccines and other therapies at different stages of development.',
    makes: ['Vaccines and other mRNA medicines sold in the United States, Europe and the rest of the world', 'A research pipeline across vaccines, cancer, regenerative and inhaled therapies'],
    founded: 2010,
    headquarters: 'Cambridge, Massachusetts',
    ceo: 'Stéphane Bancel',
    employees: 4700,
    sector: 'Health Technology',
    industry: 'Biotechnology',
    links: [wiki('Moderna'), edgar('MRNA')],
  },
  {
    slug: 'mu',
    about:
      'Micron makes memory and storage chips. DRAM and flash from Micron sit in data center servers, phones, PCs, cars and industrial equipment, and its high-bandwidth memory feeds AI accelerators.',
    makes: ['Cloud memory, including high-bandwidth memory for data centers', 'Memory and storage for enterprise, mobile and PC markets', 'Automotive and embedded memory'],
    founded: 1978,
    headquarters: 'Boise, Idaho',
    ceo: 'Sanjay Mehrotra',
    employees: 61000,
    sector: 'Electronic Technology',
    industry: 'Semiconductors',
    links: [wiki('Micron_Technology'), edgar('MU')],
  },
  {
    slug: 'lrcx',
    about:
      'Lam Research builds the machines that chip makers use to fabricate integrated circuits, mainly equipment that deposits and etches thin layers on silicon wafers. It also refurbishes and services that equipment.',
    makes: ['Wafer processing equipment sold to chip makers', 'Service, spare parts and refurbished tools'],
    founded: 1980,
    headquarters: 'Fremont, California',
    ceo: 'Timothy M. Archer',
    employees: 23300,
    sector: 'Producer Manufacturing',
    industry: 'Industrial Machinery',
    links: [wiki('Lam_Research'), edgar('LRCX')],
  },
  {
    slug: 'amzn',
    about:
      'Amazon runs online and physical stores, a marketplace for outside sellers, advertising and subscriptions, and Amazon Web Services (AWS), which rents computing, storage and databases to businesses and governments.',
    makes: ['North America and International retail, seller services, advertising and subscriptions', 'AWS cloud services'],
    founded: 1994,
    headquarters: 'Seattle, Washington',
    ceo: 'Andrew R. Jassy',
    employees: 1576000,
    sector: 'Retail Trade',
    industry: 'Internet Retail',
    links: [wiki('Amazon_(company)'), edgar('AMZN')],
  },
  {
    slug: 'spcx',
    about:
      'SpaceX designs, builds and launches rockets and spacecraft, and runs Starlink, a satellite broadband network. After acquiring xAI it also operates an AI business around its Grok model, AI apps and computing infrastructure.',
    makes: ['Launch services and spacecraft', 'Starlink satellite broadband', 'AI models, apps and computing infrastructure (Grok)'],
    founded: 2002,
    headquarters: 'Starbase, Texas',
    ceo: 'Elon Musk',
    employees: 22000,
    sector: 'Communications',
    industry: 'Specialty Telecommunications',
    links: [wiki('SpaceX'), edgar('SPCX'), { label: 'Company site', url: 'https://www.spacex.com' }],
  },
  {
    slug: 'lly',
    about:
      'Eli Lilly discovers, develops, makes and sells prescription medicines. Its products span diabetes, oncology, immunology and neuroscience, among other areas.',
    makes: ['Branded prescription medicines sold worldwide', 'Diabetes, cancer, immune and brain-health therapies'],
    founded: 1876,
    headquarters: 'Indianapolis, Indiana',
    ceo: 'David A. Ricks',
    employees: 50000,
    sector: 'Health Technology',
    industry: 'Pharmaceuticals: Major',
    links: [wiki('Eli_Lilly_and_Company'), edgar('LLY')],
  },
  {
    slug: 'meta',
    about:
      'Meta owns Facebook, Instagram, Messenger and WhatsApp, and sells advertising across them. Its Reality Labs unit builds augmented and virtual reality hardware, software and content.',
    makes: ['Family of Apps: advertising on Facebook, Instagram, Messenger and WhatsApp', 'Reality Labs: AR and VR devices and content'],
    founded: 2004,
    headquarters: 'Menlo Park, California',
    ceo: 'Mark Zuckerberg',
    employees: 78865,
    sector: 'Technology Services',
    industry: 'Internet Software/Services',
    links: [wiki('Meta_Platforms'), edgar('META')],
  },
  {
    slug: 'tsla',
    about:
      'Tesla designs and makes electric vehicles, and also sells energy storage products and solar energy systems, along with related services and regulatory credits.',
    makes: ['Automotive: electric vehicle sales and leasing, regulatory credits', 'Energy generation and storage: batteries, solar and related services'],
    founded: 2003,
    headquarters: 'Austin, Texas',
    ceo: 'Elon Musk',
    employees: 134785,
    sector: 'Consumer Durables',
    industry: 'Motor Vehicles',
    links: [wiki('Tesla,_Inc.'), edgar('TSLA')],
  },
  {
    slug: 'ant',
    about:
      'Anthropic is an AI research company. It builds the Claude family of AI models and sells them through a developer platform and applications, including Claude Code and Claude Cowork.',
    makes: ['Claude models and platform access for businesses and developers', 'Claude applications, including Claude Code and Claude Cowork'],
    founded: 2021,
    headquarters: 'San Francisco, California',
    ceo: 'Dario Amodei',
    employees: 5300,
    sector: 'Technology Services',
    industry: 'Packaged Software',
    links: [wiki('Anthropic'), edgar('ANT'), { label: 'Company site', url: 'https://www.anthropic.com' }],
  },
  {
    slug: 'aapl',
    about:
      'Apple designs and sells iPhone, Mac, iPad, Apple Watch, AirPods and other devices, plus services such as iCloud, AppleCare, the App Store, streaming and licensing.',
    makes: ['Hardware: iPhone, Mac, iPad, wearables and accessories', 'Services: iCloud, AppleCare, digital content, streaming and licensing'],
    founded: 1976,
    headquarters: 'Cupertino, California',
    ceo: 'John Ternus',
    employees: 167000,
    sector: 'Electronic Technology',
    industry: 'Telecommunications Equipment',
    links: [wiki('Apple_Inc.'), edgar('AAPL')],
  },
];

export function findProfile(slug: string | null | undefined): CompanyProfile | undefined {
  return COMPANY_PROFILES.find((p) => p.slug === (slug ?? '').toLowerCase());
}
