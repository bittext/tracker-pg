/**
 * Company earnings: income statement, cash flow and what stands out for AVGO, HOOD, MRVL and MRNA.
 * Pulled on Nov 29, 2026 from Robinhood market data: the quarterly financials feed and tagged figures in the
 * companies' SEC filings (10-K and 10-Q). Amounts are US$ millions. This is a snapshot, not a live feed.
 * Informational only, not a recommendation and not a tax document.
 */
export type EarningsKind = 'money' | 'pct' | 'ratio' | 'eps';

export interface EarningsQuarter {
  label: string;
  periodEnd: string;
  revenue: number;
  netIncome: number;
  /** Null when the feed has no gross profit for the quarter. */
  grossProfit: number | null;
}

export interface EarningsYear {
  label: string;
  periodEnd: string;
  revenue: number;
  netIncome: number;
}

/** A table that compares a current period with the same period a year earlier (and optionally year to date). */
export interface EarningsCompareRow {
  label: string;
  kind: EarningsKind;
  a: number | null;
  b: number | null;
  c?: number | null;
  d?: number | null;
  bold?: boolean;
  indent?: boolean;
}

export interface EarningsCompareTable {
  title: string;
  caption?: string;
  /** Column labels for a, b, c and d. */
  labels: string[];
  rows: EarningsCompareRow[];
}

export interface EarningsGridRow {
  label: string;
  kind: EarningsKind;
  cells: (number | null)[];
  bold?: boolean;
}

export interface EarningsGridTable {
  title: string;
  caption?: string;
  columns: string[];
  rows: EarningsGridRow[];
}

export interface EarningsStandout {
  title: string;
  text: string;
}

/** One reported quarter of EPS against the consensus estimate. */
export interface EarningsEpsPoint {
  label: string;
  date: string;
  estimate: number | null;
  actual: number;
}

/** Forward-looking and market context: next report, consensus, analyst targets and valuation. */
export interface EarningsOutlook {
  asOf: string;
  price: number;
  /** Market value in US$ billions. */
  marketCapB: number;
  pe: number | null;
  high52: number;
  low52: number;
  buy: number;
  hold: number;
  sell: number;
  targetLow: number;
  targetMean: number;
  targetHigh: number;
  targetsUpdated: string | null;
  next: {
    label: string;
    date: string;
    timing: string;
    confirmed: boolean;
    estimate: number | null;
    yearAgo: number | null;
  } | null;
  history: EarningsEpsPoint[];
  reading: EarningsStandout[];
}

export interface CompanyEarnings {
  symbol: string;
  name: string;
  slug: string;
  fiscalNote: string;
  latestLabel: string;
  ytdLabel: string;
  sources: string;
  headline: string;
  quarters: EarningsQuarter[];
  annual: EarningsYear[];
  compare: EarningsCompareTable[];
  cashFlow: EarningsGridTable;
  standouts: EarningsStandout[];
  limits: string[];
  /** Optional outlook section (next report, consensus, targets). */
  outlook?: EarningsOutlook;
  /** Overrides the page-wide pulled date when this company was pulled on a different day. */
  pulledOn?: string;
}

export const EARNINGS_PULLED_ON = 'Nov 29, 2026';

export const COMPANY_EARNINGS: CompanyEarnings[] = [
  {
    symbol: "AVGO",
    name: "Broadcom",
    slug: "avgo",
    fiscalNote: "Fiscal year ends around Nov 1. Latest reported quarter is Q3 FY2026 (ended Aug 2, 2026); Q4 FY2026 is not reported yet.",
    latestLabel: "Q3 FY2026",
    ytdLabel: "9M FY2026",
    sources: "Q3 FY2026 10-Q (filed Sep 9, 2026), FY2025 10-K (filed Dec 18, 2025) and the quarterly financials feed.",
    headline: "Revenue and profit are both growing and cash flow backs it up. Revenue has risen quarter over quarter for 11 straight quarters, growth sped up to +33% in the latest quarter, and net income is more than double last year.",
    quarters: [
      {
        label: "Q4 FY23",
        periodEnd: "2023-10-29",
        revenue: 9295.0,
        netIncome: 3524.0,
        grossProfit: 6407.0
      },
      {
        label: "Q1 FY24",
        periodEnd: "2024-02-04",
        revenue: 11961.0,
        netIncome: 1325.0,
        grossProfit: 7375.0
      },
      {
        label: "Q2 FY24",
        periodEnd: "2024-05-05",
        revenue: 12487.0,
        netIncome: 2121.0,
        grossProfit: 7776.0
      },
      {
        label: "Q3 FY24",
        periodEnd: "2024-08-04",
        revenue: 13072.0,
        netIncome: -1875.0,
        grossProfit: 8356.0
      },
      {
        label: "Q4 FY24",
        periodEnd: "2024-11-03",
        revenue: 14054.0,
        netIncome: 4324.0,
        grossProfit: 9002.0
      },
      {
        label: "Q1 FY25",
        periodEnd: "2025-02-02",
        revenue: 14916.0,
        netIncome: 5503.0,
        grossProfit: 10145.0
      },
      {
        label: "Q2 FY25",
        periodEnd: "2025-05-04",
        revenue: 15004.0,
        netIncome: 4965.0,
        grossProfit: 10197.0
      },
      {
        label: "Q3 FY25",
        periodEnd: "2025-08-03",
        revenue: 15952.0,
        netIncome: 4140.0,
        grossProfit: 10703.0
      },
      {
        label: "Q4 FY25",
        periodEnd: "2025-11-02",
        revenue: 18015.0,
        netIncome: 8518.0,
        grossProfit: 12249.0
      },
      {
        label: "Q1 FY26",
        periodEnd: "2026-02-01",
        revenue: 19311.0,
        netIncome: 7349.0,
        grossProfit: 13157.0
      },
      {
        label: "Q2 FY26",
        periodEnd: "2026-05-03",
        revenue: 22187.0,
        netIncome: 9310.0,
        grossProfit: 15415.0
      },
      {
        label: "Q3 FY26",
        periodEnd: "2026-08-02",
        revenue: 29591.0,
        netIncome: 13088.0,
        grossProfit: 20456.0
      }
    ],
    annual: [
      {
        label: "FY2020",
        periodEnd: "2020-11-01",
        revenue: 23888.0,
        netIncome: 2960.0
      },
      {
        label: "FY2021",
        periodEnd: "2021-10-31",
        revenue: 27450.0,
        netIncome: 6736.0
      },
      {
        label: "FY2022",
        periodEnd: "2022-10-30",
        revenue: 33203.0,
        netIncome: 11495.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-10-29",
        revenue: 35819.0,
        netIncome: 14082.0
      },
      {
        label: "FY2024",
        periodEnd: "2024-11-03",
        revenue: 51574.0,
        netIncome: 5895.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-11-02",
        revenue: 63887.0,
        netIncome: 23126.0
      }
    ],
    compare: [
      {
        title: "Income statement",
        caption: "US$ millions. Change is percent for amounts and points for margins.",
        labels: [
          "Q3 FY26",
          "Q3 FY25",
          "9M FY26",
          "9M FY25"
        ],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 29591,
            b: 15952,
            c: 71089,
            d: 45872,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 20456,
            b: 10703,
            c: 49028,
            d: 31045
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 69.1,
            b: 67.1,
            c: 69.0,
            d: 67.7,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 2895,
            b: 3050,
            c: 8855,
            d: 7996
          },
          {
            label: "Selling, general and administrative",
            kind: "money",
            a: 996,
            b: 1072,
            c: 3070,
            d: 3104
          },
          {
            label: "Amortization of intangibles",
            kind: "money",
            a: 2006,
            b: 2026,
            c: 5942,
            d: 6010
          },
          {
            label: "Operating income",
            kind: "money",
            a: 15955,
            b: 5887,
            c: 35306,
            d: 17976,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 53.9,
            b: 36.9,
            c: 49.7,
            d: 39.2,
            indent: true
          },
          {
            label: "Interest expense",
            kind: "money",
            a: 778,
            b: 807,
            c: 2355,
            d: 2449
          },
          {
            label: "Pre-tax income",
            kind: "money",
            a: 15275,
            b: 5285,
            c: 33600,
            d: 15860
          },
          {
            label: "Income tax",
            kind: "money",
            a: 2187,
            b: 1145,
            c: 3853,
            d: 1252
          },
          {
            label: "Effective tax rate",
            kind: "pct",
            a: 14.3,
            b: 21.7,
            c: 11.5,
            d: 7.9,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 13088,
            b: 4140,
            c: 29747,
            d: 14608,
            bold: true
          },
          {
            label: "Net margin",
            kind: "pct",
            a: 44.2,
            b: 26.0,
            c: 41.8,
            d: 31.8,
            indent: true
          }
        ]
      },
      {
        title: "Segments",
        caption: "US$ millions, as reported by segment.",
        labels: [
          "Q3 FY26",
          "Q3 FY25",
          "9M FY26",
          "9M FY25"
        ],
        rows: [
          {
            label: "Semiconductor solutions revenue",
            kind: "money",
            a: 20839,
            b: 9166,
            c: 48363,
            d: 25786,
            bold: true
          },
          {
            label: "Infrastructure software revenue",
            kind: "money",
            a: 8752,
            b: 6786,
            c: 22726,
            d: 20086,
            bold: true
          },
          {
            label: "Semiconductor solutions operating income",
            kind: "money",
            a: 12770,
            b: 5217,
            c: 29554,
            d: 14729
          },
          {
            label: "Segment margin",
            kind: "pct",
            a: 61.3,
            b: 56.9,
            c: 61.1,
            d: 57.1,
            indent: true
          },
          {
            label: "Infrastructure software operating income",
            kind: "money",
            a: 7325,
            b: 5238,
            c: 18295,
            d: 15347
          },
          {
            label: "Segment margin",
            kind: "pct",
            a: 83.7,
            b: 77.2,
            c: 80.5,
            d: 76.4,
            indent: true
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow",
      caption: "US$ millions. Free cash flow is operating cash flow minus capital spending.",
      columns: [
        "9M FY26",
        "9M FY25",
        "FY25",
        "FY24",
        "FY23"
      ],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [
            32950,
            19834,
            27537,
            19962,
            18085
          ],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [
            1013,
            386,
            623,
            548,
            452
          ]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [
            31937,
            19448,
            26914,
            19414,
            17633
          ],
          bold: true
        },
        {
          label: "Free cash flow margin",
          kind: "pct",
          cells: [
            44.9,
            42.4,
            42.1,
            37.6,
            49.2
          ]
        },
        {
          label: "Free cash flow divided by net income",
          kind: "ratio",
          cells: [
            1.07,
            1.33,
            1.16,
            3.29,
            1.25
          ]
        },
        {
          label: "Investing cash flow",
          kind: "money",
          cells: [
            -1436,
            -213,
            -580,
            -23070,
            -689
          ]
        },
        {
          label: "Financing cash flow",
          kind: "money",
          cells: [
            -23717,
            -18251,
            -20127,
            -1733,
            -15623
          ]
        },
        {
          label: "Dividends paid",
          kind: "money",
          cells: [
            9281,
            8345,
            11142,
            9814,
            7645
          ]
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [
            8450,
            2450,
            2450,
            7176,
            5824
          ]
        },
        {
          label: "Stock-based compensation",
          kind: "money",
          cells: [
            6287,
            5373,
            7568,
            5741,
            2171
          ]
        },
        {
          label: "Net income",
          kind: "money",
          cells: [
            29747,
            14608,
            23126,
            5895,
            14082
          ]
        }
      ]
    },
    standouts: [
      {
        title: "Unusually steady revenue",
        text: "Revenue has risen quarter over quarter every quarter since FY2023 Q4. Profit has not been as steady: FY2024 Q3 was a $1.9B loss, and FY2025 Q2 and Q3 fell from the prior quarter."
      },
      {
        title: "Tax benefit in Q4 FY25",
        text: "FY2025 income tax was a $397M benefit for the year. With $1.25B of tax in the first nine months, that implies about a $1.65B benefit in Q4 FY25. It lifted that quarter's net margin to 47%; pre-tax income that quarter was about $6.9B."
      },
      {
        title: "FY2024 margin and the $23.1B investing outflow",
        text: "FY2024 net margin was only 11%, and investing cash flow was -$23.1B. That is the year of the VMware acquisition. This data does not itemize it, so that link comes from background knowledge rather than the filings pulled here. Margins have recovered since."
      },
      {
        title: "Profit growing faster than revenue",
        text: "Research and development and SG&A fell in absolute terms in Q3 while revenue grew 86%. R&D went from 19.1% to 9.8% of revenue. That kind of operating leverage is unlikely to repeat at the same rate."
      },
      {
        title: "Cash is real and returned",
        text: "Free cash flow is 1.07 times net income for nine months. Dividends plus buybacks took $17.7B, 55.5% of free cash flow, the same share as a year earlier. Buybacks more than tripled while dividends rose 11%. About $6.0B of the nine-month financing outflow is not itemized in this data."
      },
      {
        title: "Capital spending is rising",
        text: "Capital spending was $1,013M for nine months against $386M a year earlier. Amortization of acquired intangibles is still about $2.0B per quarter and interest expense about $0.8B per quarter."
      }
    ],
    limits: [
      "The 10-Qs have no readable text here, so only the tagged numbers were used. What drove the jump from $22.2B to $29.6B of revenue in one quarter is not in this data.",
      "Debt, the balance sheet and valuation were not analyzed.",
      "This describes past results. It does not say whether the stock is a good buy at today's price."
    ]
  },
  {
    symbol: "HOOD",
    name: "Robinhood Markets",
    slug: "hood",
    fiscalNote: "Calendar fiscal year. Latest reported quarter is Q3 2026 (ended Sep 30, 2026).",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3 2026 10-Q (filed Oct 27, 2026), FY2025 10-K (filed Feb 18, 2026) and the quarterly financials feed.",
    headline: "Revenue is still growing, but profit is falling behind it: Q3 revenue is up 12% while net income is down 16%. A higher tax rate and costs growing faster than revenue explain the gap.",
    quarters: [
      {
        label: "Q4 2023",
        periodEnd: "2023-12-31",
        revenue: 471.0,
        netIncome: 30.0,
        grossProfit: null
      },
      {
        label: "Q1 2024",
        periodEnd: "2024-03-31",
        revenue: 618.0,
        netIncome: 157.0,
        grossProfit: null
      },
      {
        label: "Q2 2024",
        periodEnd: "2024-06-30",
        revenue: 682.0,
        netIncome: 188.0,
        grossProfit: null
      },
      {
        label: "Q3 2024",
        periodEnd: "2024-09-30",
        revenue: 637.0,
        netIncome: 150.0,
        grossProfit: null
      },
      {
        label: "Q4 2024",
        periodEnd: "2024-12-31",
        revenue: 1014.0,
        netIncome: 916.0,
        grossProfit: null
      },
      {
        label: "Q1 2025",
        periodEnd: "2025-03-31",
        revenue: 927.0,
        netIncome: 336.0,
        grossProfit: null
      },
      {
        label: "Q2 2025",
        periodEnd: "2025-06-30",
        revenue: 989.0,
        netIncome: 386.0,
        grossProfit: null
      },
      {
        label: "Q3 2025",
        periodEnd: "2025-09-30",
        revenue: 1274.0,
        netIncome: 556.0,
        grossProfit: null
      },
      {
        label: "Q4 2025",
        periodEnd: "2025-12-31",
        revenue: 1283.0,
        netIncome: 605.0,
        grossProfit: null
      },
      {
        label: "Q1 2026",
        periodEnd: "2026-03-31",
        revenue: 1067.0,
        netIncome: 350.0,
        grossProfit: null
      },
      {
        label: "Q2 2026",
        periodEnd: "2026-06-30",
        revenue: 1308.0,
        netIncome: 561.0,
        grossProfit: null
      },
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 1424.0,
        netIncome: 468.0,
        grossProfit: null
      }
    ],
    annual: [
      {
        label: "2021",
        periodEnd: "2021-12-31",
        revenue: 1815.1,
        netIncome: -3686.4
      },
      {
        label: "2022",
        periodEnd: "2022-12-31",
        revenue: 1358.0,
        netIncome: -1028.0
      },
      {
        label: "2023",
        periodEnd: "2023-12-31",
        revenue: 1865.0,
        netIncome: -541.0
      },
      {
        label: "2024",
        periodEnd: "2024-12-31",
        revenue: 2951.0,
        netIncome: 1411.0
      },
      {
        label: "2025",
        periodEnd: "2025-12-31",
        revenue: 4473.0,
        netIncome: 1883.0
      }
    ],
    compare: [
      {
        title: "Income statement",
        caption: "US$ millions. Change is percent for amounts and points for margins.",
        labels: [
          "Q3 2026",
          "Q3 2025",
          "9M 2026",
          "9M 2025"
        ],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 1424,
            b: 1274,
            c: 3799,
            d: 3190,
            bold: true
          },
          {
            label: "Operating expenses",
            kind: "money",
            a: 739,
            b: 639,
            c: 2129,
            d: 1746
          },
          {
            label: "Operating expenses as share of revenue",
            kind: "pct",
            a: 51.9,
            b: 50.2,
            c: 56.0,
            d: 54.7,
            indent: true
          },
          {
            label: "Pre-tax income",
            kind: "money",
            a: 625,
            b: 634,
            c: 1745,
            d: 1447
          },
          {
            label: "Income tax",
            kind: "money",
            a: 149,
            b: 78,
            c: 350,
            d: 169
          },
          {
            label: "Effective tax rate",
            kind: "pct",
            a: 23.8,
            b: 12.3,
            c: 20.1,
            d: 11.7,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 468,
            b: 556,
            c: 1379,
            d: 1278,
            bold: true
          },
          {
            label: "Net margin",
            kind: "pct",
            a: 32.9,
            b: 43.6,
            c: 36.3,
            d: 40.1,
            indent: true
          }
        ]
      },
      {
        title: "Revenue mix",
        caption: "US$ millions. Transaction-based revenue is the sum of its five lines. The last row is total revenue minus transaction-based revenue minus the other lines shown; it is not itemized in this data.",
        labels: [
          "Q3 2026",
          "Q3 2025",
          "9M 2026",
          "9M 2025"
        ],
        rows: [
          {
            label: "Options",
            kind: "money",
            a: 399,
            b: 304,
            c: 1001,
            d: 809,
            indent: true
          },
          {
            label: "Event contracts (Predict)",
            kind: "money",
            a: 173,
            b: 27,
            c: 433,
            d: 40,
            indent: true
          },
          {
            label: "Equities",
            kind: "money",
            a: 121,
            b: 86,
            c: 332,
            d: 208,
            indent: true
          },
          {
            label: "Crypto",
            kind: "money",
            a: 120,
            b: 268,
            c: 354,
            d: 680,
            indent: true
          },
          {
            label: "Other transaction-based",
            kind: "money",
            a: 54,
            b: 45,
            c: 146,
            d: 115,
            indent: true
          },
          {
            label: "Transaction-based revenue",
            kind: "money",
            a: 867,
            b: 730,
            c: 2266,
            d: 1852,
            bold: true
          },
          {
            label: "Gold subscriptions",
            kind: "money",
            a: 62,
            b: 47,
            c: 166,
            d: 129
          },
          {
            label: "Proxy revenues",
            kind: "money",
            a: 7,
            b: 7,
            c: 57,
            d: 52
          },
          {
            label: "Other financial services",
            kind: "money",
            a: 142,
            b: 88,
            c: 370,
            d: 235
          },
          {
            label: "Other revenue",
            kind: "money",
            a: 73,
            b: 34,
            c: 147,
            d: 54
          },
          {
            label: "Not itemized in this data",
            kind: "money",
            a: 273,
            b: 368,
            c: 793,
            d: 868
          },
          {
            label: "Total revenue",
            kind: "money",
            a: 1424,
            b: 1274,
            c: 3799,
            d: 3190,
            bold: true
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow",
      caption: "US$ millions. Capital spending is not fully tagged; only software development costs are shown.",
      columns: [
        "9M 2026",
        "9M 2025",
        "FY2025",
        "FY2024",
        "FY2023"
      ],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [
            3983,
            2575,
            1638,
            -157,
            1181
          ],
          bold: true
        },
        {
          label: "Investing cash flow",
          kind: "money",
          cells: [
            -1533,
            699,
            141,
            -148,
            -582
          ]
        },
        {
          label: "Financing cash flow",
          kind: "money",
          cells: [
            2439,
            -708,
            -590,
            -345,
            -610
          ]
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [
            689,
            553,
            653,
            257,
            608
          ]
        },
        {
          label: "Stock-based compensation",
          kind: "money",
          cells: [
            277,
            229,
            305,
            304,
            871
          ]
        },
        {
          label: "Software development costs",
          kind: "money",
          cells: [
            32,
            28,
            null,
            null,
            null
          ]
        },
        {
          label: "Net income",
          kind: "money",
          cells: [
            1379,
            1278,
            1883,
            1411,
            -541
          ]
        },
        {
          label: "Operating cash flow divided by net income",
          kind: "ratio",
          cells: [
            2.89,
            2.01,
            0.87,
            -0.11,
            null
          ]
        }
      ]
    },
    standouts: [
      {
        title: "The tax rate roughly doubled",
        text: "Pre-tax income is flat in Q3 (-1%), so the 16% fall in net income comes mostly from tax. The effective rate went from 12.3% to 23.8% in Q3 and from 11.7% to 20.1% over nine months."
      },
      {
        title: "Costs are growing faster than revenue",
        text: "Operating expenses are up 22% over nine months against revenue up 19%, so costs now take 56% of revenue, up from 55%. Combined with the tax rate, the net margin fell from 47% in Q4 2025 to 33% in Q3 2026."
      },
      {
        title: "Growth is slowing and shifting",
        text: "Revenue grew 58% in FY2024, 52% in FY2025 and 19% over the first nine months of 2026. Event contracts ($433M for nine months) are now bigger than crypto ($354M) or equities ($332M). Crypto revenue has roughly halved, so Q3 growth leans on a product that barely existed a year ago."
      },
      {
        title: "One-off tax benefit in FY2024",
        text: "FY2024 net income of $1,411M included a $347M tax benefit, so pre-tax income was about $1,064M. The Q4 2024 net margin of 90% reflects it."
      },
      {
        title: "Operating cash flow is not a clean profit measure",
        text: "Operating cash flow was 2.9 times net income in 2026 but negative in FY2024 while net income was $1.4B. For a broker, customer balances move this line a lot. This data does not show what drove the swings."
      },
      {
        title: "Buybacks and stock compensation",
        text: "Buybacks took about 50% of net income in 2026, up from 43% a year earlier. Stock-based compensation runs at about 7% of revenue, down from 47% in FY2023."
      }
    ],
    limits: [
      "The Q3 2026 10-Q has no readable text here, so only tagged numbers were used. Why costs rose or why taxes jumped is not in this data.",
      "Capital spending is not fully tagged, so free cash flow is not calculated.",
      "This describes past results. It does not say whether the stock is a good buy."
    ]
  },
  {
    symbol: "MRVL",
    name: "Marvell Technology",
    slug: "mrvl",
    fiscalNote: "Fiscal year ends around Jan 31. Latest reported quarter is Q2 FY2027 (ended Aug 1, 2026); Q3 FY2027 is not reported yet.",
    latestLabel: "Q2 FY2027",
    ytdLabel: "6M FY2027",
    sources: "Q2 FY2027 10-Q (filed Aug 28, 2026), FY2026 10-K (filed Mar 11, 2026) and the quarterly financials feed.",
    headline: "Revenue growth is speeding up (+37% in Q2) and operating income is positive, but net income is small and uneven. Six-month net income is below last year even though revenue and operating income are higher.",
    quarters: [
      {
        label: "Q3 FY24",
        periodEnd: "2023-10-28",
        revenue: 1418.6,
        netIncome: -164.3,
        grossProfit: 551.2
      },
      {
        label: "Q4 FY24",
        periodEnd: "2024-02-03",
        revenue: 1426.5,
        netIncome: -392.7,
        grossProfit: 664.1
      },
      {
        label: "Q1 FY25",
        periodEnd: "2024-05-04",
        revenue: 1160.9,
        netIncome: -215.6,
        grossProfit: 527.8
      },
      {
        label: "Q2 FY25",
        periodEnd: "2024-08-03",
        revenue: 1272.9,
        netIncome: -193.3,
        grossProfit: 587.6
      },
      {
        label: "Q3 FY25",
        periodEnd: "2024-11-02",
        revenue: 1516.1,
        netIncome: -676.3,
        grossProfit: 349.4
      },
      {
        label: "Q4 FY25",
        periodEnd: "2025-02-01",
        revenue: 1817.4,
        netIncome: 200.2,
        grossProfit: 917.4
      },
      {
        label: "Q1 FY26",
        periodEnd: "2025-05-03",
        revenue: 1895.3,
        netIncome: 177.9,
        grossProfit: 952.4
      },
      {
        label: "Q2 FY26",
        periodEnd: "2025-08-02",
        revenue: 2006.1,
        netIncome: 194.8,
        grossProfit: 1010.6
      },
      {
        label: "Q3 FY26",
        periodEnd: "2025-11-01",
        revenue: 2074.5,
        netIncome: 1901.3,
        grossProfit: 1069.8
      },
      {
        label: "Q4 FY26",
        periodEnd: "2026-01-31",
        revenue: 2218.7,
        netIncome: 396.1,
        grossProfit: 1147.9
      },
      {
        label: "Q1 FY27",
        periodEnd: "2026-05-02",
        revenue: 2417.8,
        netIncome: 34.5,
        grossProfit: 1260.8
      },
      {
        label: "Q2 FY27",
        periodEnd: "2026-08-01",
        revenue: 2739.3,
        netIncome: 308.0,
        grossProfit: 1455.6
      }
    ],
    annual: [
      {
        label: "FY2022",
        periodEnd: "2022-01-29",
        revenue: 4462.4,
        netIncome: -421.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-01-28",
        revenue: 5919.6,
        netIncome: -163.5
      },
      {
        label: "FY2024",
        periodEnd: "2024-02-03",
        revenue: 5507.7,
        netIncome: -933.4
      },
      {
        label: "FY2025",
        periodEnd: "2025-02-01",
        revenue: 5767.3,
        netIncome: -885.0
      },
      {
        label: "FY2026",
        periodEnd: "2026-01-31",
        revenue: 8194.6,
        netIncome: 2670.1
      }
    ],
    compare: [
      {
        title: "Income statement",
        caption: "US$ millions. Pre-tax income is net income plus income tax (not tagged separately). Change is percent for amounts and points for margins.",
        labels: [
          "Q2 FY27",
          "Q2 FY26",
          "6M FY27",
          "6M FY26"
        ],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 2739.3,
            b: 2006.1,
            c: 5157.1,
            d: 3901.4,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 1455.6,
            b: 1010.6,
            c: 2716.4,
            d: 1963.0
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 53.1,
            b: 50.4,
            c: 52.7,
            d: 50.3,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 741.1,
            b: 519.0,
            c: 1393.4,
            d: 1026.7
          },
          {
            label: "Selling, general and administrative",
            kind: "money",
            a: 257.6,
            b: 192.8,
            c: 516.0,
            d: 379.2
          },
          {
            label: "Amortization of intangibles",
            kind: "money",
            a: 214.9,
            b: 243.7,
            c: 440.1,
            d: 489.4
          },
          {
            label: "Operating income",
            kind: "money",
            a: 459.7,
            b: 290.1,
            c: 799.1,
            d: 560.7,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 16.8,
            b: 14.5,
            c: 15.5,
            d: 14.4,
            indent: true
          },
          {
            label: "Pre-tax income",
            kind: "money",
            a: 378.3,
            b: 233.7,
            c: 461.6,
            d: 449.6
          },
          {
            label: "Income tax",
            kind: "money",
            a: 70.3,
            b: 38.9,
            c: 119.1,
            d: 76.9
          },
          {
            label: "Net income",
            kind: "money",
            a: 308.0,
            b: 194.8,
            c: 342.5,
            d: 372.7,
            bold: true
          },
          {
            label: "Net margin",
            kind: "pct",
            a: 11.2,
            b: 9.7,
            c: 6.6,
            d: 9.6,
            indent: true
          }
        ]
      },
      {
        title: "Revenue by end market",
        caption: "US$ millions, as reported.",
        labels: [
          "Q2 FY27",
          "Q2 FY26",
          "6M FY27",
          "6M FY26"
        ],
        rows: [
          {
            label: "Data center",
            kind: "money",
            a: 2171.5,
            b: 1490.5,
            c: 4004.2,
            d: 2931.1,
            bold: true
          },
          {
            label: "Data center share of revenue",
            kind: "pct",
            a: 79.3,
            b: 74.3,
            c: 77.6,
            d: 75.1,
            indent: true
          },
          {
            label: "Communications and other",
            kind: "money",
            a: 567.8,
            b: 515.6,
            c: 1152.9,
            d: 970.3,
            bold: true
          }
        ]
      },
      {
        title: "Revenue by country",
        caption: "US$ millions, as reported (location as tagged in the filing).",
        labels: [
          "Q2 FY27",
          "Q2 FY26",
          "6M FY27",
          "6M FY26"
        ],
        rows: [
          {
            label: "China",
            kind: "money",
            a: 1161.5,
            b: 583.4,
            c: 2219.4,
            d: 1292.3
          },
          {
            label: "Singapore",
            kind: "money",
            a: 337.3,
            b: 141.5,
            c: 497.3,
            d: 304.6
          },
          {
            label: "Taiwan",
            kind: "money",
            a: 456.8,
            b: 541.2,
            c: 976.5,
            d: 868.5
          },
          {
            label: "United States",
            kind: "money",
            a: 190.8,
            b: 310.8,
            c: 361.3,
            d: 616.0
          },
          {
            label: "Other countries",
            kind: "money",
            a: 592.9,
            b: 429.2,
            c: 1102.6,
            d: 820.0
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow",
      caption: "US$ millions. Free cash flow is operating cash flow minus capital spending. Ratios are blank where net income was negative.",
      columns: [
        "6M FY27",
        "6M FY26",
        "FY2026",
        "FY2025",
        "FY2024"
      ],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [
            1244.3,
            794.5,
            1750.5,
            1681.2,
            1370.5
          ],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [
            282.4,
            166.3,
            354.1,
            284.6,
            336.3
          ]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [
            961.9,
            628.2,
            1396.4,
            1396.6,
            1034.2
          ],
          bold: true
        },
        {
          label: "Free cash flow divided by net income",
          kind: "ratio",
          cells: [
            2.81,
            1.69,
            0.52,
            null,
            null
          ]
        },
        {
          label: "Investing cash flow",
          kind: "money",
          cells: [
            -1551.7,
            -171.3,
            2097.8,
            -300.7,
            -350.5
          ]
        },
        {
          label: "Financing cash flow",
          kind: "money",
          cells: [
            1601.4,
            -347.1,
            -2157.8,
            -1383.0,
            -980.2
          ]
        },
        {
          label: "Dividends paid",
          kind: "money",
          cells: [
            107.7,
            103.5,
            205.1,
            207.5,
            206.8
          ]
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [
            400.0,
            540.0,
            2040.1,
            725.0,
            150.0
          ]
        },
        {
          label: "Stock-based compensation",
          kind: "money",
          cells: [
            533.8,
            295.7,
            590.8,
            597.4,
            609.8
          ]
        },
        {
          label: "Operating income",
          kind: "money",
          cells: [
            799.1,
            560.7,
            1322.9,
            -720.3,
            -567.7
          ]
        },
        {
          label: "Net income",
          kind: "money",
          cells: [
            342.5,
            372.7,
            2670.1,
            -885.0,
            -933.4
          ]
        }
      ]
    },
    standouts: [
      {
        title: "Q3 FY26 net income was a one-off",
        text: "Net income was $1,901M on $2,074M of revenue in Q3 FY26 (a 92% margin). For the full year FY2026, net income of $2,670M was twice operating income of $1,323M, and investing cash flow was +$2.1B. This data does not say what the one-off was."
      },
      {
        title: "Operating income turned positive",
        text: "Operating income went from -$720M in FY2025 to +$1,323M in FY2026, and was $460M in Q2 FY27 (+58% year over year). Operating margin is 16.8%, up from 14.5%."
      },
      {
        title: "Net income lags operating income",
        text: "Six-month net income is $342.5M against $372.7M a year ago even though operating income is up 43%. Between operating income and pre-tax income there is a gap of about $256M in Q1 and about $81M in Q2 (interest and other items, not itemized in this data). Q1 FY27 net income was only $34.5M."
      },
      {
        title: "Data center is 79% of revenue",
        text: "Data center revenue is $2,171M in Q2 (+46%), up from 74% of revenue to 79%. Communications and other grew 10%."
      },
      {
        title: "Geography is shifting",
        text: "Revenue from China doubled (+99%) to $1,162M in Q2 and Singapore more than doubled, while the United States fell 39% to $191M and Taiwan fell 16%. China is now 42% of the quarter."
      },
      {
        title: "Stock compensation up, buybacks down",
        text: "Stock-based compensation is $534M for six months, up 81%, and is 10.4% of revenue against 7.6%. Buybacks were $2,040M in FY2026 but $400M for the first six months of FY2027. Capital spending is up 70%."
      },
      {
        title: "Cash raised and invested",
        text: "Six-month financing cash flow was +$1,601M and investing was -$1,552M. The source of the financing inflow and what was bought are not itemized in this data."
      }
    ],
    limits: [
      "The 10-Qs have no readable text here, so only tagged numbers were used. What the Q3 FY26 one-off was, and what sits between operating and pre-tax income, are not in this data.",
      "Debt, the balance sheet and valuation were not analyzed.",
      "This describes past results. It does not say whether the stock is a good buy."
    ]
  },
  {
    symbol: "MRNA",
    name: "Moderna",
    slug: "mrna",
    fiscalNote: "Calendar fiscal year. Latest reported quarter is Q3 2026 (ended Sep 30, 2026). Revenue is highly seasonal, so compare the same quarter year over year.",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3 2026 10-Q (filed Nov 6, 2026), FY2025 10-K (filed Feb 20, 2026) and the quarterly financials feed.",
    headline: "Q3 2026 was profitable ($162M net income), the first profit since Q3 2024 (a tiny $13M). But nine months are still a $1.96B loss, operating cash flow is -$2.7B, and revenue is lumpy: almost all of it is the COVID-19 vaccine.",
    quarters: [
      {
        label: "Q4 2023",
        periodEnd: "2023-12-31",
        revenue: 2811.0,
        netIncome: 217.0,
        grossProfit: 1882.0
      },
      {
        label: "Q1 2024",
        periodEnd: "2024-03-31",
        revenue: 167.0,
        netIncome: -1175.0,
        grossProfit: 71.0
      },
      {
        label: "Q2 2024",
        periodEnd: "2024-06-30",
        revenue: 241.0,
        netIncome: -1279.0,
        grossProfit: 126.0
      },
      {
        label: "Q3 2024",
        periodEnd: "2024-09-30",
        revenue: 1862.0,
        netIncome: 13.0,
        grossProfit: 1348.0
      },
      {
        label: "Q4 2024",
        periodEnd: "2024-12-31",
        revenue: 966.0,
        netIncome: -1120.0,
        grossProfit: 227.0
      },
      {
        label: "Q1 2025",
        periodEnd: "2025-03-31",
        revenue: 108.0,
        netIncome: -971.0,
        grossProfit: 18.0
      },
      {
        label: "Q2 2025",
        periodEnd: "2025-06-30",
        revenue: 142.0,
        netIncome: -825.0,
        grossProfit: 23.0
      },
      {
        label: "Q3 2025",
        periodEnd: "2025-09-30",
        revenue: 1016.0,
        netIncome: -200.0,
        grossProfit: 809.0
      },
      {
        label: "Q4 2025",
        periodEnd: "2025-12-31",
        revenue: 678.0,
        netIncome: -826.0,
        grossProfit: 226.0
      },
      {
        label: "Q1 2026",
        periodEnd: "2026-03-31",
        revenue: 389.0,
        netIncome: -1343.0,
        grossProfit: -566.0
      },
      {
        label: "Q2 2026",
        periodEnd: "2026-06-30",
        revenue: 145.0,
        netIncome: -782.0,
        grossProfit: 52.0
      },
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 1313.0,
        netIncome: 162.0,
        grossProfit: 995.0
      }
    ],
    annual: [
      {
        label: "2020",
        periodEnd: "2020-12-31",
        revenue: 803.4,
        netIncome: -747.1
      },
      {
        label: "2021",
        periodEnd: "2021-12-31",
        revenue: 18471.0,
        netIncome: 12202.0
      },
      {
        label: "2022",
        periodEnd: "2022-12-31",
        revenue: 19263.0,
        netIncome: 8362.0
      },
      {
        label: "2023",
        periodEnd: "2023-12-31",
        revenue: 6848.0,
        netIncome: -4714.0
      },
      {
        label: "2024",
        periodEnd: "2024-12-31",
        revenue: 3236.0,
        netIncome: -3561.0
      },
      {
        label: "2025",
        periodEnd: "2025-12-31",
        revenue: 1944.0,
        netIncome: -2822.0
      }
    ],
    compare: [
      {
        title: "Income statement",
        caption: "US$ millions. Gross profit is revenue minus cost of sales. Change is percent for amounts and points for margins; change is blank where the prior figure is negative.",
        labels: [
          "Q3 2026",
          "Q3 2025",
          "9M 2026",
          "9M 2025"
        ],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 1313,
            b: 1016,
            c: 1847,
            d: 1266,
            bold: true
          },
          {
            label: "Cost of sales",
            kind: "money",
            a: 318,
            b: 207,
            c: 1366,
            d: 416
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 995,
            b: 809,
            c: 481,
            d: 850
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 75.8,
            b: 79.6,
            c: 26.0,
            d: 67.1,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 583,
            b: 801,
            c: 1883,
            d: 2357
          },
          {
            label: "Selling, general and administrative",
            kind: "money",
            a: 282,
            b: 268,
            c: 671,
            d: 710
          },
          {
            label: "Operating income",
            kind: "money",
            a: 130,
            b: -260,
            c: -2073,
            d: -2217,
            bold: true
          },
          {
            label: "Interest income",
            kind: "money",
            a: 62,
            b: 73,
            c: 201,
            d: 244
          },
          {
            label: "Income tax",
            kind: "money",
            a: 9,
            b: 13,
            c: 33,
            d: 27
          },
          {
            label: "Net income",
            kind: "money",
            a: 162,
            b: -200,
            c: -1963,
            d: -1996,
            bold: true
          }
        ]
      },
      {
        title: "Revenue by product",
        caption: "US$ millions. Other revenue is total revenue minus product sales.",
        labels: [
          "Q3 2026",
          "Q3 2025",
          "9M 2026",
          "9M 2025"
        ],
        rows: [
          {
            label: "COVID-19 vaccine",
            kind: "money",
            a: 1244,
            b: 971,
            c: 1680,
            d: 1168,
            indent: true
          },
          {
            label: "RSV vaccine",
            kind: "money",
            a: 29,
            b: 2,
            c: 39,
            d: 4,
            indent: true
          },
          {
            label: "Product sales",
            kind: "money",
            a: 1273,
            b: 973,
            c: 1719,
            d: 1172,
            bold: true
          },
          {
            label: "Other revenue",
            kind: "money",
            a: 40,
            b: 43,
            c: 128,
            d: 94
          },
          {
            label: "Total revenue",
            kind: "money",
            a: 1313,
            b: 1016,
            c: 1847,
            d: 1266,
            bold: true
          },
          {
            label: "COVID-19 share of revenue",
            kind: "pct",
            a: 94.7,
            b: 95.6,
            c: 91.0,
            d: 92.3,
            indent: true
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow",
      caption: "US$ millions. Free cash flow is operating cash flow minus capital spending. Buybacks for the nine-month periods were not returned in this data.",
      columns: [
        "9M 2026",
        "9M 2025",
        "FY2025",
        "FY2024",
        "FY2023"
      ],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [
            -2715,
            -2803,
            -1873,
            -3004,
            -3118
          ],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [
            146,
            153,
            192,
            1051,
            707
          ]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [
            -2861,
            -2956,
            -2065,
            -4055,
            -3825
          ],
          bold: true
        },
        {
          label: "Investing cash flow",
          kind: "money",
          cells: [
            -1462,
            1994,
            1946,
            1949,
            4206
          ]
        },
        {
          label: "Financing cash flow",
          kind: "money",
          cells: [
            2776,
            12,
            593,
            56,
            -1377
          ]
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [
            null,
            null,
            2,
            0,
            1153
          ]
        },
        {
          label: "Stock-based compensation",
          kind: "money",
          cells: [
            351,
            370,
            483,
            429,
            305
          ]
        },
        {
          label: "Net income",
          kind: "money",
          cells: [
            -1963,
            -1996,
            -2822,
            -3561,
            -4714
          ]
        }
      ]
    },
    standouts: [
      {
        title: "Revenue is lumpy and seasonal",
        text: "Since the start of 2025 quarterly revenue has ranged from $108M to $1,313M. Q3 is the big quarter ($1,016M in 2025, $1,313M in 2026) against about $145M in Q2, so quarter over quarter is not meaningful. Q3 2026 revenue is up 29% year over year."
      },
      {
        title: "First profitable quarter since Q3 2024",
        text: "Net income was +$162M in Q3 2026 against -$200M a year earlier. Within the 12 quarters shown, the only other profitable quarters were Q4 2023 ($217M) and Q3 2024 ($13M)."
      },
      {
        title: "Still a loss over nine months",
        text: "Nine-month net income is -$1,963M (against -$1,996M) and operating cash flow is -$2,715M. Cash and equivalents were $1,195M on Sep 30, 2026 against $2,595M on Dec 31, 2025; investments are not in this data."
      },
      {
        title: "Cost cuts are visible",
        text: "Research and development is down 20% over nine months ($1,883M against $2,357M) and 27% in Q3. SG&A is down 5%. Capital spending is $146M against $153M, and was $1,051M in FY2024."
      },
      {
        title: "Cost of sales swallowed revenue in the first half",
        text: "Cost of sales was $1,366M for nine months against $416M a year earlier. In the first half it was about $1,048M against $534M of revenue, a gross loss. That is why Q1 2026 shows a -145% gross margin. This data does not say why."
      },
      {
        title: "Almost all revenue is one product",
        text: "The COVID-19 vaccine is $1,680M of $1,847M (91%) over nine months. RSV vaccine revenue is only $39M. Annual revenue has shrunk from $19.3B in 2022 to $1.9B in 2025."
      },
      {
        title: "Large financing inflow",
        text: "Nine-month financing cash flow was +$2,776M against +$12M a year earlier, and investing was -$1,462M. The source of the financing inflow is not itemized in this data."
      }
    ],
    limits: [
      "The 10-Qs have no readable text here, so only tagged numbers were used. Why cost of sales jumped and where the financing came from are not in this data.",
      "Investments, debt and the full balance sheet were not analyzed, so cash runway is not calculated.",
      "This describes past results. It does not say whether the stock is a good buy."
    ]
  }
];

export function findCompanyEarnings(slug: string | null): CompanyEarnings | undefined {
  return COMPANY_EARNINGS.find((c) => c.slug === (slug ?? '').toLowerCase());
}
