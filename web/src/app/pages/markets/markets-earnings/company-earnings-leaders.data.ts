/**
 * Company earnings for MU, LRCX, AMZN, SPCX, LLY, META, TSLA, ANT and AAPL, with an outlook section
 * (next report, consensus EPS, analyst targets, valuation). Pulled on Nov 30, 2026 from Robinhood market data:
 * the quarterly and annual financials feeds, tagged figures in SEC filings (10-K, 10-Q), the earnings calendar,
 * analyst ratings and quotes. Amounts are US$ millions unless noted. This is a snapshot, not a live feed.
 * Informational only, not a recommendation and not a tax document.
 */
import { CompanyEarnings } from './company-earnings.data';

export const MARKET_LEADERS_PULLED_ON = 'Nov 30, 2026';

export const MARKET_LEADERS_EARNINGS: CompanyEarnings[] = [
  {
    symbol: "MU",
    name: "Micron Technology",
    slug: "mu",
    fiscalNote: "Fiscal year ends around Sep 1 (FY2026 was a 53-week year ended Sep 3, 2026). Latest reported quarter is Q4 FY2026; Q1 FY2027 is due Dec 17, 2026.",
    latestLabel: "Q4 FY2026",
    ytdLabel: "FY2026",
    sources: "FY2026 10-K, the quarterly and annual financials feed, and the earnings calendar.",
    headline: "The steepest earnings upswing of the nine. Revenue was $133.2B in FY2026, up from $37.4B, and net income rose from $8.5B to $85.0B. Gross margin reached 86.8% in the latest quarter. The stock trades at 8.7 times trailing earnings and is 45% below its June high, so the market is treating this as peak-cycle profit.",
    quarters: [
      {
        label: "Q1 FY24",
        periodEnd: "2023-11-30",
        revenue: 4726.0,
        netIncome: -1234.0,
        grossProfit: -35.0
      },
      {
        label: "Q2 FY24",
        periodEnd: "2024-02-29",
        revenue: 5824.0,
        netIncome: 793.0,
        grossProfit: 1079.0
      },
      {
        label: "Q3 FY24",
        periodEnd: "2024-05-30",
        revenue: 6811.0,
        netIncome: 332.0,
        grossProfit: 1832.0
      },
      {
        label: "Q4 FY24",
        periodEnd: "2024-08-29",
        revenue: 7750.0,
        netIncome: 887.0,
        grossProfit: 2737.0
      },
      {
        label: "Q1 FY25",
        periodEnd: "2024-11-28",
        revenue: 8709.0,
        netIncome: 1870.0,
        grossProfit: 3348.0
      },
      {
        label: "Q2 FY25",
        periodEnd: "2025-02-27",
        revenue: 8053.0,
        netIncome: 1583.0,
        grossProfit: 2963.0
      },
      {
        label: "Q3 FY25",
        periodEnd: "2025-05-29",
        revenue: 9301.0,
        netIncome: 1885.0,
        grossProfit: 3508.0
      },
      {
        label: "Q4 FY25",
        periodEnd: "2025-08-28",
        revenue: 11315.0,
        netIncome: 3201.0,
        grossProfit: 5054.0
      },
      {
        label: "Q1 FY26",
        periodEnd: "2025-11-27",
        revenue: 13643.0,
        netIncome: 5240.0,
        grossProfit: 7646.0
      },
      {
        label: "Q2 FY26",
        periodEnd: "2026-02-26",
        revenue: 23860.0,
        netIncome: 13785.0,
        grossProfit: 17755.0
      },
      {
        label: "Q3 FY26",
        periodEnd: "2026-05-28",
        revenue: 41456.0,
        netIncome: 28243.0,
        grossProfit: 35056.0
      },
      {
        label: "Q4 FY26",
        periodEnd: "2026-09-03",
        revenue: 54229.0,
        netIncome: 37701.0,
        grossProfit: 47047.0
      }
    ],
    annual: [
      {
        label: "FY2022",
        periodEnd: "2022-09-01",
        revenue: 30758.0,
        netIncome: 8687.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-08-31",
        revenue: 15540.0,
        netIncome: -5833.0
      },
      {
        label: "FY2024",
        periodEnd: "2024-08-29",
        revenue: 25111.0,
        netIncome: 778.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-08-28",
        revenue: 37378.0,
        netIncome: 8539.0
      },
      {
        label: "FY2026",
        periodEnd: "2026-09-03",
        revenue: 133188.0,
        netIncome: 84969.0
      }
    ],
    compare: [
      {
        title: "Income statement, fiscal year",
        caption: "US$ millions except per share. FY2026 had 53 weeks. Gross profit is the sum of the four quarters in the feed.",
        labels: ["FY2026", "FY2025", "FY2025", "FY2024"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 133188.0,
            b: 37378.0,
            c: 37378.0,
            d: 25111.0,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 107504.0,
            b: 14873.0,
            c: 14873.0,
            d: 5613.0
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 80.72,
            b: 39.79,
            c: 39.79,
            d: 22.35,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 5650,
            b: 3798,
            c: 3798,
            d: 3430,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 99340,
            b: 9770,
            c: 9770,
            d: 1304,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 74.59,
            b: 26.14,
            c: 26.14,
            d: 5.19,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 84969.0,
            b: 8539.0,
            c: 8539.0,
            d: 778.0,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 74.33,
            b: 7.59,
            c: 7.59,
            d: 0.7
          }
        ]
      },
      {
        title: "Balance sheet at year end",
        caption: "US$ millions. Long-term debt is the figure tagged in the 10-K and may exclude the current portion.",
        labels: ["Sep 3, 2026", "Aug 28, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 38364,
            b: 9642
          },
          {
            label: "Long-term debt",
            kind: "money",
            a: 2792,
            b: null
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 138378,
            b: 54165
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, fiscal year",
      caption: "US$ millions. Free cash flow is operating cash flow minus purchases of property and equipment.",
      columns: ["FY2026", "FY2025", "FY2024"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [89675, 17525, 8507],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-30712, -15857, -8386]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [58963, 1668, 121],
          bold: true
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [-650, 0, -300]
        },
        {
          label: "Capex as % of revenue",
          kind: "pct",
          cells: [23.06, 42.42, 33.4]
        }
      ]
    },
    standouts: [
      {
        title: "Profit grew faster than revenue by a wide margin",
        text: "Revenue rose 256% in FY2026, but net income rose about tenfold because the gross margin jumped from 39.8% to 80.7% for the year (86.8% in Q4 alone, against 44.7% a year earlier). That points to pricing, not volume: selling prices rose far faster than costs."
      },
      {
        title: "This business has swung from loss to boom before",
        text: "FY2023 was a $5.8B loss on $15.5B of revenue; FY2022 earned $8.7B on $30.8B. Memory is a commodity, and profit at this level has historically been followed by a supply response and falling prices. The question for the stock is how long the margins last, not whether the quarter was good."
      },
      {
        title: "Cash is piling up and debt is nearly gone",
        text: "Free cash flow was $59.0B in FY2026 against $1.7B the year before. Cash is $38.4B, long-term debt $2.8B, equity $138.4B. Buybacks were only $650M, so most of the cash is being kept, which is the safe position for a cyclical company."
      },
      {
        title: "Spending is rising, which is how past cycles turned",
        text: "Capital spending nearly doubled to $30.7B. It is still only 23% of revenue (42% in FY2025), but more supply coming online is the usual way memory prices eventually fall. Watch the capex guide and inventory."
      },
      {
        title: "The beats are getting smaller",
        text: "EPS beat estimates in all six quarters on file, but the margin of the beat fell from +41.9% (Q2 FY26) to +24.3% to +6.1% in Q4 FY26. Analysts have caught up with the run rate, so the next quarters need to beat a much higher bar."
      }
    ],
    limits: ["Segment data (cloud, data-center, mobile and automotive units, HBM versus conventional DRAM) was not available, so what drove the price and margin jump is inferred from the totals.", "Management guidance for next quarter was not in the data. Projections shown are the consensus EPS estimate and analyst price targets only.", "Quarterly net income comes from the financials feed; operating income, R&D, EPS, debt and cash flow come from tagged figures in the 10-K."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 690.34,
      marketCapB: 884.3,
      pe: 8.7,
      high52: 1255.0,
      low52: 221.69,
      buy: 51,
      hold: 4,
      sell: 0,
      targetLow: 775.0,
      targetMean: 1583.3,
      targetHigh: 3000.0,
      targetsUpdated: "2026-11-20",
      next: {
        label: "Q1 FY27",
        date: "2026-12-17",
        timing: "after the close",
        confirmed: true,
        estimate: 38.19,
        yearAgo: 4.78
      },
      history: [
        {
          label: "Q3 FY25",
          date: "2025-06-25",
          estimate: 1.61,
          actual: 1.91
        },
        {
          label: "Q4 FY25",
          date: "2025-09-23",
          estimate: 2.79,
          actual: 3.03
        },
        {
          label: "Q1 FY26",
          date: "2025-12-17",
          estimate: 3.82,
          actual: 4.78
        },
        {
          label: "Q2 FY26",
          date: "2026-03-18",
          estimate: 8.6,
          actual: 12.2
        },
        {
          label: "Q3 FY26",
          date: "2026-06-24",
          estimate: 20.2,
          actual: 25.11
        },
        {
          label: "Q4 FY26",
          date: "2026-09-30",
          estimate: 31.5,
          actual: 33.42
        }
      ],
      reading: [
        {
          title: "The market is pricing a peak, not a trend",
          text: "At $690 the stock is at 8.7 times trailing EPS and about 4.5 times the December-quarter estimate if that quarter simply repeated four times (a rough cross-check, not a forecast). For a company growing this fast that is very low, and it says investors expect memory prices and margins to fall. Analysts disagree: 51 of 55 say buy and the mean target is $1,583."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $38.19 for Q1 FY27 (Dec 17), +14% on Q4 FY26 and about eight times the $4.78 of a year ago. A beat is expected; the stock will react to the gross margin, the supply and capex plan, and any sign that contract prices have stopped rising."
        },
        {
          title: "What would change the picture",
          text: "Upside: demand for AI memory stays supply-constrained through 2027. Downside: hyperscaler spending slows (Amazon, Meta and SpaceX spent about $307B on capex in nine months, and that is this company's demand), or new supply arrives. Either shows first in the gross margin and the guide."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "LRCX",
    name: "Lam Research",
    slug: "lrcx",
    fiscalNote: "Fiscal year ends in late June. Latest reported quarter is Q1 FY2027 (ended Sep 27, 2026); Q2 FY2027 is due Jan 27, 2027. Entered as \"LRCZ\"; no such ticker exists, so this is treated as LRCX.",
    latestLabel: "Q1 FY2027",
    ytdLabel: "Q1 FY2027",
    sources: "Q1 FY2027 10-Q, the quarterly and annual financials feed, and the earnings calendar.",
    headline: "Chip-equipment demand is accelerating. Revenue was $8.2B in the latest quarter, up 54% from a year ago and 22% from the prior quarter, with net income up 76%. The stock is nonetheless 55% below its high, the largest fall of the nine, so the market is discounting a slowdown that the numbers do not yet show.",
    quarters: [
      {
        label: "Q2 FY24",
        periodEnd: "2023-12-24",
        revenue: 3758.26,
        netIncome: 954.27,
        grossProfit: 1757.45
      },
      {
        label: "Q3 FY24",
        periodEnd: "2024-03-31",
        revenue: 3793.56,
        netIncome: 965.83,
        grossProfit: 1800.54
      },
      {
        label: "Q4 FY24",
        periodEnd: "2024-06-30",
        revenue: 3871.51,
        netIncome: 1020.28,
        grossProfit: 1840.1
      },
      {
        label: "Q1 FY25",
        periodEnd: "2024-09-29",
        revenue: 4167.98,
        netIncome: 1116.44,
        grossProfit: 2002.68
      },
      {
        label: "Q2 FY25",
        periodEnd: "2024-12-29",
        revenue: 4376.05,
        netIncome: 1191.02,
        grossProfit: 2072.98
      },
      {
        label: "Q3 FY25",
        periodEnd: "2025-03-30",
        revenue: 4720.18,
        netIncome: 1330.67,
        grossProfit: 2313.69
      },
      {
        label: "Q4 FY25",
        periodEnd: "2025-06-29",
        revenue: 5171.39,
        netIncome: 1720.09,
        grossProfit: 2589.71
      },
      {
        label: "Q1 FY26",
        periodEnd: "2025-09-28",
        revenue: 5324.17,
        netIncome: 1568.66,
        grossProfit: 2684.88
      },
      {
        label: "Q2 FY26",
        periodEnd: "2025-12-28",
        revenue: 5344.79,
        netIncome: 1593.99,
        grossProfit: 2651.16
      },
      {
        label: "Q3 FY26",
        periodEnd: "2026-03-29",
        revenue: 5841.49,
        netIncome: 1825.46,
        grossProfit: 2910.53
      },
      {
        label: "Q4 FY26",
        periodEnd: "2026-06-28",
        revenue: 6722.24,
        netIncome: 2277.28,
        grossProfit: 3478.74
      },
      {
        label: "Q1 FY27",
        periodEnd: "2026-09-27",
        revenue: 8219.42,
        netIncome: 2753.14,
        grossProfit: 4298.85
      }
    ],
    annual: [
      {
        label: "FY2022",
        periodEnd: "2022-06-26",
        revenue: 17227.04,
        netIncome: 4605.29
      },
      {
        label: "FY2023",
        periodEnd: "2023-06-25",
        revenue: 17428.52,
        netIncome: 4510.93
      },
      {
        label: "FY2024",
        periodEnd: "2024-06-30",
        revenue: 14905.39,
        netIncome: 3827.77
      },
      {
        label: "FY2025",
        periodEnd: "2025-06-29",
        revenue: 18435.59,
        netIncome: 5358.22
      },
      {
        label: "FY2026",
        periodEnd: "2026-06-28",
        revenue: 23232.69,
        netIncome: 7265.4
      }
    ],
    compare: [
      {
        title: "Income statement, latest quarter and fiscal year",
        caption: "US$ millions except per share. Fiscal-year figures come from the annual feed, which has revenue and net income only.",
        labels: ["Q1 FY27", "Q1 FY26", "FY2026", "FY2025"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 8219.42,
            b: 5324.17,
            c: 23233,
            d: 18436,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 4298.85,
            b: 2684.88,
            c: 11725.31,
            d: 8979.06
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 52.3,
            b: 50.43,
            c: 50.47,
            d: 48.7,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 666.4,
            b: 576.45,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 3283.73,
            b: 1829.09,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 39.95,
            b: 34.35,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 2753.14,
            b: 1568.66,
            c: 7265,
            d: 5358,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 2.19,
            b: 1.24
          }
        ]
      },
      {
        title: "Balance sheet",
        caption: "US$ millions.",
        labels: ["Sep 27, 2026", "Jun 28, 2026", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 7437.38,
            b: 5579.17
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 13908.47,
            b: 12470.92
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, latest quarter",
      caption: "US$ millions. Free cash flow is operating cash flow minus purchases of property and equipment.",
      columns: ["Q1 FY27", "Q1 FY26"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [3497.65, 1778.96],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-257.7, -185.12]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [3239.95, 1593.84],
          bold: true
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [-1024.96, -975.79]
        },
        {
          label: "Dividends",
          kind: "money",
          cells: [-325.4, -291.98]
        }
      ]
    },
    standouts: [
      {
        title: "Growth is speeding up, with operating leverage",
        text: "Quarterly revenue went from $5.3B to $8.2B in a year. Operating income rose 80% against revenue up 54%, taking the operating margin from 34.4% to 40.0%. Fixed costs are being spread over far more sales, which is the upside of an equipment business."
      },
      {
        title: "Very cash generative",
        text: "Operating cash flow nearly doubled to $3.5B in the quarter with only $258M of capex, so free cash flow was about $3.2B. Buybacks ($1.0B) and the dividend ($325M) together used less than half of it, and cash rose to $7.4B."
      },
      {
        title: "The smallest beat in seven quarters",
        text: "EPS of $2.20 against a $2.18 estimate is a +0.9% beat, the weakest on file (previous beats were 3% to 11%). Estimates have caught up with the business, which leaves less room for positive surprises."
      },
      {
        title: "Most cyclical link in the chain",
        text: "Equipment makers sell when chipmakers expand capacity. Revenue fell 14% in FY2024 before recovering. The stock fell 55% from its high while quarterly profit was still rising, which usually means the market is looking at next year's capacity plans, not this quarter."
      }
    ],
    limits: ["The ticker \"LRCZ\" does not exist; this page assumes you meant LRCX, Lam Research. Tell me if you meant a different company.", "Revenue by region or customer (China exposure, memory versus foundry mix) and backlog or guidance were not in the data.", "Only one quarter of tagged figures was pulled, so operating income, R&D and cash flow are compared with the same quarter a year ago, not trended."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 197.97,
      marketCapB: 247.3,
      pe: 28.7,
      high52: 438.5,
      low52: 153.15,
      buy: 30,
      hold: 5,
      sell: 0,
      targetLow: 255.0,
      targetMean: 363.81,
      targetHigh: 500.0,
      targetsUpdated: "2026-11-07",
      next: {
        label: "Q2 FY27",
        date: "2027-01-27",
        timing: "after the close",
        confirmed: false,
        estimate: 2.35,
        yearAgo: 1.27
      },
      history: [
        {
          label: "Q3 FY25",
          date: "2025-04-23",
          estimate: 0.98,
          actual: 1.04
        },
        {
          label: "Q4 FY25",
          date: "2025-07-30",
          estimate: 1.2,
          actual: 1.33
        },
        {
          label: "Q1 FY26",
          date: "2025-10-22",
          estimate: 1.22,
          actual: 1.26
        },
        {
          label: "Q2 FY26",
          date: "2026-01-28",
          estimate: 1.17,
          actual: 1.27
        },
        {
          label: "Q3 FY26",
          date: "2026-04-22",
          estimate: 1.36,
          actual: 1.47
        },
        {
          label: "Q4 FY26",
          date: "2026-07-29",
          estimate: 1.68,
          actual: 1.82
        },
        {
          label: "Q1 FY27",
          date: "2026-10-21",
          estimate: 2.18,
          actual: 2.2
        }
      ],
      reading: [
        {
          title: "Down 55% while earnings accelerate",
          text: "At $198 the stock is 28.7 times trailing EPS and well below the $255 lowest analyst target. The gap between rising results and a falling price is the market pricing a downturn in chipmaker spending; the 30 buy ratings and $364 mean target say analysts see it differently, and even the lowest target is 29% above the price."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $2.35 for Q2 FY27 (Jan 27), +7% on the latest quarter and 85% above the $1.27 of a year ago. With the beat shrinking to +0.9%, the guide for the following quarter matters more than the quarter itself."
        },
        {
          title: "Where it connects to the other names",
          text: "Lam's demand comes from memory and logic makers such as Micron. If Micron's capex rises (it nearly doubled to $30.7B), Lam benefits; if memory prices roll over and capex plans are cut, equipment orders fall first."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "AMZN",
    name: "Amazon",
    slug: "amzn",
    fiscalNote: "Calendar fiscal year. Latest reported quarter is Q3 2026 (ended Sep 30, 2026); Q4 2026 is due Feb 4, 2027.",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3, Q2 and Q1 2026 10-Qs, FY2025 10-K, the quarterly financials feed, and the earnings calendar.",
    headline: "Operations are strong but the headline profit is not. Q3 operating income rose 61% to $28.1B, yet net income fell 2% because earlier quarters were inflated by $53.4B (Q2) of non-operating gains. Capital spending of $175.7B in nine months now exceeds operating cash flow by $62B, and long-term debt has risen to $181B.",
    quarters: [
      {
        label: "Q4 2023",
        periodEnd: "2023-12-31",
        revenue: 169961.0,
        netIncome: 10624.0,
        grossProfit: 77408.0
      },
      {
        label: "Q1 2024",
        periodEnd: "2024-03-31",
        revenue: 143313.0,
        netIncome: 10431.0,
        grossProfit: 70680.0
      },
      {
        label: "Q2 2024",
        periodEnd: "2024-06-30",
        revenue: 147977.0,
        netIncome: 13485.0,
        grossProfit: 74192.0
      },
      {
        label: "Q3 2024",
        periodEnd: "2024-09-30",
        revenue: 158877.0,
        netIncome: 15328.0,
        grossProfit: 77900.0
      },
      {
        label: "Q4 2024",
        periodEnd: "2024-12-31",
        revenue: 187792.0,
        netIncome: 20004.0,
        grossProfit: 88899.0
      },
      {
        label: "Q1 2025",
        periodEnd: "2025-03-31",
        revenue: 155667.0,
        netIncome: 17127.0,
        grossProfit: 78691.0
      },
      {
        label: "Q2 2025",
        periodEnd: "2025-06-30",
        revenue: 167702.0,
        netIncome: 18164.0,
        grossProfit: 86893.0
      },
      {
        label: "Q3 2025",
        periodEnd: "2025-09-30",
        revenue: 180169.0,
        netIncome: 21187.0,
        grossProfit: 91499.0
      },
      {
        label: "Q4 2025",
        periodEnd: "2025-12-31",
        revenue: 213386.0,
        netIncome: 21192.0,
        grossProfit: 103427.0
      },
      {
        label: "Q1 2026",
        periodEnd: "2026-03-31",
        revenue: 181519.0,
        netIncome: 30255.0,
        grossProfit: 94056.0
      },
      {
        label: "Q2 2026",
        periodEnd: "2026-06-30",
        revenue: 200606.0,
        netIncome: 62647.0,
        grossProfit: 104828.0
      },
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 201944.0,
        netIncome: 20685.0,
        grossProfit: 107371.0
      }
    ],
    annual: [
      {
        label: "FY2021",
        periodEnd: "2021-12-31",
        revenue: 469822.0,
        netIncome: 33364.0
      },
      {
        label: "FY2022",
        periodEnd: "2022-12-31",
        revenue: 513983.0,
        netIncome: -2722.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-12-31",
        revenue: 574785.0,
        netIncome: 30425.0
      },
      {
        label: "FY2024",
        periodEnd: "2024-12-31",
        revenue: 637959.0,
        netIncome: 59248.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-12-31",
        revenue: 716924.0,
        netIncome: 77670.0
      }
    ],
    compare: [
      {
        title: "Income statement, latest quarter and year to date",
        caption: "US$ millions except per share. Non-operating income is everything below operating income other than tax.",
        labels: ["Q3 2026", "Q3 2025", "9M 2026", "9M 2025"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 201944.0,
            b: 180169.0,
            c: 584069.0,
            d: 503538.0,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 107371.0,
            b: 91499.0,
            c: 306255.0,
            d: 257083.0
          },
          {
            label: "Technology and infrastructure expense",
            kind: "money",
            a: 34814,
            b: 28962,
            c: 97539,
            d: 79122,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 28076,
            b: 17422,
            c: 79389,
            d: 54998,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 13.9,
            b: 9.67,
            c: 13.59,
            d: 10.92,
            indent: true
          },
          {
            label: "Non-operating income (expense)",
            kind: "money",
            a: -1207,
            b: 10748,
            c: 68171,
            d: 15708
          },
          {
            label: "Income tax",
            kind: "money",
            a: 6180,
            b: 6910,
            c: 33939,
            d: 14141
          },
          {
            label: "Net income",
            kind: "money",
            a: 20685.0,
            b: 21187.0,
            c: 113587.0,
            d: 56478.0,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 1.89,
            b: 1.95,
            c: 10.42,
            d: 5.22
          }
        ]
      },
      {
        title: "Balance sheet",
        caption: "US$ millions.",
        labels: ["Sep 30, 2026", "Dec 31, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 55783,
            b: 86810
          },
          {
            label: "Long-term debt",
            kind: "money",
            a: 180887,
            b: 68836
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 613601,
            b: 411065
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, year to date and trailing twelve months",
      caption: "US$ millions. Capital spending is purchases of productive assets as tagged in the 10-Q. Free cash flow is operating cash flow minus that.",
      columns: ["9M 2026", "9M 2025", "Last 12 months", "Prior 12 months"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [113841, 85055, 168300, 130691],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-175670, -92297, -215192, -120131]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [-61829, -7242, -46892, 10560],
          bold: true
        }
      ]
    },
    standouts: [
      {
        title: "Net income is not the number to watch this year",
        text: "Q2 net income was $62.6B on operating income of only $27.5B because non-operating income was +$53.4B; the nine-month figure is +$68.2B against +$15.7B last year. Q3 flipped to -$1.2B, which is why net income fell while operating income grew 61%. The filing data does not itemise the gain; Amazon is a large Anthropic (ANT) investor, so valuation gains on that stake are the most likely source, but check the 10-Q notes. Judge the business on operating income."
      },
      {
        title: "Operating profit is improving fast",
        text: "Operating margin rose from 9.7% to 13.9% in the quarter and from 10.9% to 13.6% over nine months, while revenue grew 12%. Gross margin also rose to 53.2% from 50.8%."
      },
      {
        title: "The AI build-out is outrunning cash flow",
        text: "Nine-month capital spending was $175.7B, up 90%, and Q3 alone was $77.3B, more than double last year. Operating cash flow grew 34% to $113.8B, so free cash flow was -$61.8B. Over the last twelve months it is -$46.9B against +$10.6B a year earlier."
      },
      {
        title: "Funded by debt and cash",
        text: "Long-term debt went from $68.8B to $180.9B in nine months and cash fell from $86.8B to $55.8B. Equity rose to $613.6B, partly because of those retained gains."
      },
      {
        title: "Real misses show up when gains are stripped out",
        text: "The reported EPS beats in Q1 ($2.78) and Q2 ($5.75) came from the gains. Q4 2025 and Q3 2026 both missed estimates (-1.0% and -4.1%). Q3 EPS of $1.89 was below the year-ago $1.95."
      }
    ],
    limits: ["AWS, advertising and retail segment results were not available, so the source of the operating-margin gain cannot be split by business.", "The $53.4B Q2 non-operating item is not broken out in the data pulled. The link to Anthropic is an inference.", "Capital spending uses the tagged \"productive assets\" figure, which can include finance-lease additions, so it may differ from the cash-flow-statement capex line."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 258.13,
      marketCapB: 2791.2,
      pe: 20.5,
      high52: 287.2,
      low52: 196.0,
      buy: 69,
      hold: 4,
      sell: 0,
      targetLow: 230.0,
      targetMean: 327.94,
      targetHigh: 405.0,
      targetsUpdated: "2026-11-07",
      next: {
        label: "Q4 2026",
        date: "2027-02-04",
        timing: "after the close",
        confirmed: false,
        estimate: 2.41,
        yearAgo: 1.95
      },
      history: [
        {
          label: "Q1 2025",
          date: "2025-05-01",
          estimate: 1.36,
          actual: 1.59
        },
        {
          label: "Q2 2025",
          date: "2025-07-31",
          estimate: 1.33,
          actual: 1.68
        },
        {
          label: "Q3 2025",
          date: "2025-10-30",
          estimate: 1.57,
          actual: 1.95
        },
        {
          label: "Q4 2025",
          date: "2026-02-05",
          estimate: 1.97,
          actual: 1.95
        },
        {
          label: "Q1 2026",
          date: "2026-04-29",
          estimate: 1.64,
          actual: 2.78
        },
        {
          label: "Q2 2026",
          date: "2026-07-30",
          estimate: 1.82,
          actual: 5.75
        },
        {
          label: "Q3 2026",
          date: "2026-10-29",
          estimate: 1.97,
          actual: 1.89
        }
      ],
      reading: [
        {
          title: "Valuation is flattered by the gains",
          text: "The 20.5 trailing P/E uses GAAP EPS that includes the investment gains; on operating earnings the stock is more expensive. At $258 it is 10% below its high, the mean target is $328 (+27%) and 69 of 73 analysts rate it a buy."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $2.41 for Q4 2026 (Feb 4), +24% on the $1.95 of a year ago. EPS missed estimates in two of the last three quarters, so the focus will be on operating income growth, AWS growth and the 2027 capex plan."
        },
        {
          title: "The key risk is return on spend",
          text: "Spending is above operating cash flow and being financed with debt. If AI and cloud revenue growth keeps pace, this works. If growth slows before the capacity is used, depreciation and interest rise ahead of revenue."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "SPCX",
    name: "SpaceX (including xAI)",
    slug: "spcx",
    fiscalNote: "Calendar fiscal year. Newly public: only the Q3 2026 quarter (ended Sep 30, 2026) is in the financials feed. Q4 2026 is due Feb 17, 2027.",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3 2026 10-Q, the quarterly financials feed (one quarter), and the earnings calendar.",
    headline: "A fast-growing, very capital-hungry business that has just turned profitable. Q3 revenue was $14.6B with an operating profit of $2.8B and net income of $4.4B, but nine-month capital spending of $48.1B is more than three times operating cash flow, and R&D is $11.7B. History is too short to trend.",
    quarters: [
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 14575.0,
        netIncome: 4404.0,
        grossProfit: 9097.0
      }
    ],
    annual: [],
    compare: [
      {
        title: "Income statement, latest quarter and year to date",
        caption: "US$ millions except per share. Year-earlier revenue is not available from the feed.",
        labels: ["Q3 2026", "Q3 2025", "9M 2026", "9M 2025"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 14575,
            b: null,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 9097,
            b: null
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 62.42,
            b: null,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 4596,
            b: 2291,
            c: 11658,
            d: 5806,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 2791,
            b: -273,
            c: 705,
            d: -1216,
            bold: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 4404,
            b: -1054,
            c: -413,
            d: -2590,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 0.35,
            b: -0.36,
            c: -0.15,
            d: -0.89
          }
        ]
      },
      {
        title: "Balance sheet",
        caption: "US$ millions. Equity jumped between December 2025 and June 2026, consistent with the share sale and the xAI deal; the filing detail was not pulled.",
        labels: ["Sep 30, 2026", "Dec 31, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 51294,
            b: 24747
          },
          {
            label: "Long-term debt",
            kind: "money",
            a: 37861,
            b: 21659
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 176768,
            b: 2573
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, year to date",
      caption: "US$ millions. Free cash flow is operating cash flow minus purchases of property and equipment.",
      columns: ["9M 2026", "9M 2025"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [13097, 4120],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-48069, -13846]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [-34972, -9726],
          bold: true
        }
      ]
    },
    standouts: [
      {
        title: "Operating profit has turned, from a loss of $273M to $2.8B",
        text: "Nine-month operating income is +$705M against -$1,216M last year, with most of it earned in Q3 (a 19.1% operating margin, 62.4% gross margin)."
      },
      {
        title: "Net income is higher than operating income",
        text: "Q3 net income was $4.4B on $2.8B of operating income, so roughly $1.6B net came from below the operating line (interest, investment gains and tax). The data does not break it out. Operating income is the cleaner measure."
      },
      {
        title: "Spending is 3.7 times operating cash flow",
        text: "Nine-month capex was $48.1B (up 247%) against operating cash flow of $13.1B, so free cash flow was -$35.0B. It is being funded from cash on hand and new debt: cash is $51.3B, long-term debt $37.9B (from $21.7B)."
      },
      {
        title: "R&D is heavy at 31% of revenue",
        text: "R&D doubled to $11.7B in nine months ($4.6B in Q3). This includes the AI work that came with xAI, so this is two businesses with different economics: launch and Starlink connectivity, and AI infrastructure."
      },
      {
        title: "Only two quarters of beats",
        text: "EPS beat in both reported quarters (-$0.09 against -$0.16, then $0.35 against $0.16), but with so little history the beats do not say much about how reliable estimates are."
      }
    ],
    limits: ["Only one quarter of revenue is in the feed: no year-earlier revenue, no growth rate and no annual history. Growth cannot be calculated.", "The company's segments (launch, Starlink, AI) were not in the data, so the mix behind the margin cannot be shown.", "The jump in equity and the source of below-the-line income in Q3 are not itemised here; confirm in the 10-Q."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 137.94,
      marketCapB: 1873.4,
      pe: null,
      high52: 225.64,
      low52: 104.83,
      buy: 37,
      hold: 8,
      sell: 3,
      targetLow: 105.0,
      targetMean: 250.38,
      targetHigh: 800.0,
      targetsUpdated: "2026-10-20",
      next: {
        label: "Q4 2026",
        date: "2027-02-17",
        timing: "after the close",
        confirmed: false,
        estimate: 0.37,
        yearAgo: null
      },
      history: [
        {
          label: "Q2 2026",
          date: "2026-08-04",
          estimate: -0.16,
          actual: -0.09
        },
        {
          label: "Q3 2026",
          date: "2026-10-20",
          estimate: 0.16,
          actual: 0.35
        }
      ],
      reading: [
        {
          title: "A $1.9 trillion valuation on one profitable quarter",
          text: "The stock is $138, 39% below its high of $225.64. Annualising Q3 revenue ($58B) puts it at about 32 times sales, so the price rests on growth and on the AI and connectivity businesses scaling well beyond today's numbers."
        },
        {
          title: "The widest range of expert views",
          text: "Price targets run from $105 to $800 with a mean of $250 (+82%). There are 37 buy, 8 hold and 3 sell ratings; the targets were last updated Oct 20. The spread shows how little consensus there is."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $0.37 for Q4 2026 (Feb 17), against $0.35 in Q3. Capex versus operating cash flow, and whether the Q3 profit holds without below-the-line items, matter more than the EPS."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "LLY",
    name: "Eli Lilly",
    slug: "lly",
    fiscalNote: "Calendar fiscal year. Latest reported quarter is Q3 2026 (ended Sep 30, 2026); Q4 2026 is due Feb 3, 2027.",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3 2026 10-Q, FY2025 10-K, the quarterly financials feed, and the earnings calendar.",
    headline: "The best growth story among the large caps: revenue is $86.5B over the last twelve months, up 46% and three times FY2022. Margins are slipping though. Q3 revenue rose 39% but net income only 16%, and the stock is at 45.7 times trailing earnings with analysts' average target only 9% above the price.",
    quarters: [
      {
        label: "Q4 2023",
        periodEnd: "2023-12-31",
        revenue: 9353.4,
        netIncome: 2189.7,
        grossProfit: 7565.4
      },
      {
        label: "Q1 2024",
        periodEnd: "2024-03-31",
        revenue: 8768.0,
        netIncome: 2242.9,
        grossProfit: 7094.5
      },
      {
        label: "Q2 2024",
        periodEnd: "2024-06-30",
        revenue: 11302.8,
        netIncome: 2967.0,
        grossProfit: 9132.6
      },
      {
        label: "Q3 2024",
        periodEnd: "2024-09-30",
        revenue: 11439.1,
        netIncome: 970.3,
        grossProfit: 9268.3
      },
      {
        label: "Q4 2024",
        periodEnd: "2024-12-31",
        revenue: 13532.8,
        netIncome: 4409.8,
        grossProfit: 11129.0
      },
      {
        label: "Q1 2025",
        periodEnd: "2025-03-31",
        revenue: 12728.5,
        netIncome: 2759.3,
        grossProfit: 10504.3
      },
      {
        label: "Q2 2025",
        periodEnd: "2025-06-30",
        revenue: 15557.7,
        netIncome: 5660.5,
        grossProfit: 13109.9
      },
      {
        label: "Q3 2025",
        periodEnd: "2025-09-30",
        revenue: 17600.8,
        netIncome: 5582.5,
        grossProfit: 14592.5
      },
      {
        label: "Q4 2025",
        periodEnd: "2025-12-31",
        revenue: 19292.0,
        netIncome: 6637.7,
        grossProfit: 15920.3
      },
      {
        label: "Q1 2026",
        periodEnd: "2026-03-31",
        revenue: 19799.0,
        netIncome: 7396.0,
        grossProfit: 16222.0
      },
      {
        label: "Q2 2026",
        periodEnd: "2026-06-30",
        revenue: 22974.0,
        netIncome: 7095.0,
        grossProfit: 19706.0
      },
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 24397.0,
        netIncome: 6451.0,
        grossProfit: 20464.0
      }
    ],
    annual: [
      {
        label: "FY2021",
        periodEnd: "2021-12-31",
        revenue: 28318.4,
        netIncome: 5581.7
      },
      {
        label: "FY2022",
        periodEnd: "2022-12-31",
        revenue: 28541.4,
        netIncome: 6244.8
      },
      {
        label: "FY2023",
        periodEnd: "2023-12-31",
        revenue: 34124.1,
        netIncome: 5240.4
      },
      {
        label: "FY2024",
        periodEnd: "2024-12-31",
        revenue: 45042.7,
        netIncome: 10590.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-12-31",
        revenue: 65179.0,
        netIncome: 20640.0
      }
    ],
    compare: [
      {
        title: "Income statement, latest quarter and year to date",
        caption: "US$ millions except per share. R&D excludes acquired in-process R&D. The 10-Q tags pre-tax income, not operating income.",
        labels: ["Q3 2026", "Q3 2025", "9M 2026", "9M 2025"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 24397.0,
            b: 17600.8,
            c: 67170.0,
            d: 45887.0,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 20464.0,
            b: 14592.5,
            c: 56392.0,
            d: 38206.7
          },
          {
            label: "Research and development",
            kind: "money",
            a: 4247,
            b: 3466,
            c: 11576,
            d: 9536,
            indent: true
          },
          {
            label: "Pre-tax income",
            kind: "money",
            a: 8406,
            b: 7233,
            c: 26503,
            d: 17465,
            bold: true
          },
          {
            label: "Pre-tax margin",
            kind: "pct",
            a: 34.46,
            b: 41.09,
            c: 39.46,
            d: 38.06,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 6451.0,
            b: 5582.5,
            c: 20942.0,
            d: 14002.3,
            bold: true
          },
          {
            label: "Net margin",
            kind: "pct",
            a: 26.44,
            b: 31.72,
            c: 31.18,
            d: 30.51,
            indent: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 7.22,
            b: 6.21,
            c: 23.42,
            d: 15.56
          }
        ]
      },
      {
        title: "Balance sheet",
        caption: "US$ millions.",
        labels: ["Sep 30, 2026", "Dec 31, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 4885,
            b: 7268
          },
          {
            label: "Long-term debt",
            kind: "money",
            a: 46986,
            b: 40868
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 40271,
            b: 26535
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, year to date",
      caption: "US$ millions. Capital spending was not tagged in the data pulled, so free cash flow is not shown.",
      columns: ["9M 2026", "9M 2025"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [27420, 13588],
          bold: true
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [-4334, -2600]
        },
        {
          label: "Dividends",
          kind: "money",
          cells: [-4635, -4039]
        }
      ]
    },
    standouts: [
      {
        title: "Growth is exceptional and consistent",
        text: "Revenue went from $28.5B (FY2022) to $65.2B (FY2025) and $86.5B over the last twelve months. Quarterly revenue has climbed every quarter in 2026: $19.8B, $23.0B, $24.4B. Net income was $20.6B in FY2025, double FY2024."
      },
      {
        title: "Profit is growing slower than sales",
        text: "Q3 net margin was 26.4% against 31.7% a year ago and 37.4% in Q1. Pre-tax margin fell from 41.1% to 34.5%. R&D (+22%) and other costs are rising, and the data does not show what else, such as acquired R&D or launch costs, is behind it. This is the thing to check in the 10-Q."
      },
      {
        title: "Cash flow doubled",
        text: "Operating cash flow was $27.4B in nine months against $13.6B. Buybacks and dividends took $9.0B. Cash fell to $4.9B and long-term debt rose to $47.0B, so growth investment (plants, acquisitions) is being financed partly by borrowing."
      },
      {
        title: "Beat every quarter on file",
        text: "Seven straight EPS beats, ranging from +8% to +39%, though the reported \"actual\" is an adjusted figure ($7.48 in Q3) while GAAP EPS was $7.22."
      }
    ],
    limits: ["Product-level sales (Mounjaro, Zepbound, orforglipron and others) were not in the data, so growth cannot be split by drug or by price versus volume.", "EPS \"actual\" in the earnings calendar is a company-adjusted figure and differs from GAAP EPS in the filings; both are shown where they appear.", "Capital spending was not tagged in the figures pulled, so free cash flow is not calculated."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 1394.04,
      marketCapB: 1311.4,
      pe: 45.7,
      high52: 1475.25,
      low52: 850.51,
      buy: 27,
      hold: 4,
      sell: 2,
      targetLow: 940.0,
      targetMean: 1514.44,
      targetHigh: 1720.0,
      targetsUpdated: "2026-11-07",
      next: {
        label: "Q4 2026",
        date: "2027-02-03",
        timing: "before the open",
        confirmed: false,
        estimate: 11.23,
        yearAgo: 7.54
      },
      history: [
        {
          label: "Q1 2025",
          date: "2025-05-01",
          estimate: 3.02,
          actual: 3.34
        },
        {
          label: "Q2 2025",
          date: "2025-08-07",
          estimate: 5.6,
          actual: 6.31
        },
        {
          label: "Q3 2025",
          date: "2025-10-30",
          estimate: 5.96,
          actual: 7.02
        },
        {
          label: "Q4 2025",
          date: "2026-02-04",
          estimate: 6.96,
          actual: 7.54
        },
        {
          label: "Q1 2026",
          date: "2026-04-30",
          estimate: 6.85,
          actual: 8.55
        },
        {
          label: "Q2 2026",
          date: "2026-08-05",
          estimate: 6.01,
          actual: 8.38
        },
        {
          label: "Q3 2026",
          date: "2026-10-29",
          estimate: 6.36,
          actual: 7.48
        }
      ],
      reading: [
        {
          title: "Priced for the growth to continue",
          text: "At $1,394 the stock is 6% below its high with a $1.31 trillion market value. The mean target of $1,514 is just 9% above; 27 of 33 analysts say buy, 2 say sell, and targets range from $940 to $1,720. Little of the upside is in the average target, so what moves the stock is whether growth beats it."
        },
        {
          title: "The Q4 estimate is a big step up",
          text: "Consensus is $11.23 for Q4 2026 (Feb 3), against $7.48 in Q3 and $7.54 a year ago (+49%). That is a high bar, and the data does not say why the estimate jumps; it may include launch timing or one-offs. A miss on this quarter would hurt a stock at 45 times earnings."
        },
        {
          title: "What to watch",
          text: "Whether margins stop shrinking, how fast the new pipeline products add revenue, and the borrowing level as capacity is built. Pricing pressure on obesity drugs is the key outside risk."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "META",
    name: "Meta Platforms",
    slug: "meta",
    fiscalNote: "Calendar fiscal year. Latest reported quarter is Q3 2026 (ended Sep 30, 2026); Q4 2026 is due Jan 27, 2027.",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3, Q2 and Q1 2026 10-Qs, FY2025 10-K, the quarterly financials feed, and the earnings calendar.",
    headline: "Revenue is growing 26% but profit is being squeezed by AI spending. Operating margin has halved from 40.1% to 20.1% in a year, capital spending is up 72%, buybacks have stopped and cash has fallen from $35.9B to $11.2B. Reported net income is distorted by tax items in both years.",
    quarters: [
      {
        label: "Q4 2023",
        periodEnd: "2023-12-31",
        revenue: 40112.0,
        netIncome: 14018.0,
        grossProfit: 32416.0
      },
      {
        label: "Q1 2024",
        periodEnd: "2024-03-31",
        revenue: 36455.0,
        netIncome: 12369.0,
        grossProfit: 29815.0
      },
      {
        label: "Q2 2024",
        periodEnd: "2024-06-30",
        revenue: 39071.0,
        netIncome: 13465.0,
        grossProfit: 31763.0
      },
      {
        label: "Q3 2024",
        periodEnd: "2024-09-30",
        revenue: 40589.0,
        netIncome: 15688.0,
        grossProfit: 33214.0
      },
      {
        label: "Q4 2024",
        periodEnd: "2024-12-31",
        revenue: 48386.0,
        netIncome: 20838.0,
        grossProfit: 39548.0
      },
      {
        label: "Q1 2025",
        periodEnd: "2025-03-31",
        revenue: 42314.0,
        netIncome: 16644.0,
        grossProfit: 34742.0
      },
      {
        label: "Q2 2025",
        periodEnd: "2025-06-30",
        revenue: 47516.0,
        netIncome: 18337.0,
        grossProfit: 39025.0
      },
      {
        label: "Q3 2025",
        periodEnd: "2025-09-30",
        revenue: 51242.0,
        netIncome: 2709.0,
        grossProfit: 42036.0
      },
      {
        label: "Q4 2025",
        periodEnd: "2025-12-31",
        revenue: 59894.0,
        netIncome: 22768.0,
        grossProfit: 48988.0
      },
      {
        label: "Q1 2026",
        periodEnd: "2026-03-31",
        revenue: 56311.0,
        netIncome: 26773.0,
        grossProfit: 46093.0
      },
      {
        label: "Q2 2026",
        periodEnd: "2026-06-30",
        revenue: 60801.0,
        netIncome: 15848.0,
        grossProfit: 49471.0
      },
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 64601.0,
        netIncome: 9860.0,
        grossProfit: 51232.0
      }
    ],
    annual: [
      {
        label: "FY2021",
        periodEnd: "2021-12-31",
        revenue: 117929.0,
        netIncome: 39370.0
      },
      {
        label: "FY2022",
        periodEnd: "2022-12-31",
        revenue: 116609.0,
        netIncome: 23200.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-12-31",
        revenue: 134902.0,
        netIncome: 39098.0
      },
      {
        label: "FY2024",
        periodEnd: "2024-12-31",
        revenue: 164501.0,
        netIncome: 62360.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-12-31",
        revenue: 200966.0,
        netIncome: 60458.0
      }
    ],
    compare: [
      {
        title: "Income statement, latest quarter and year to date",
        caption: "US$ millions except per share. Pre-tax income is shown because tax items swing net income.",
        labels: ["Q3 2026", "Q3 2025", "9M 2026", "9M 2025"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 64601.0,
            b: 51242.0,
            c: 181713.0,
            d: 141072.0,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 51232.0,
            b: 42036.0,
            c: 146796.0,
            d: 115803.0
          },
          {
            label: "Research and development",
            kind: "money",
            a: 20054,
            b: 15144,
            c: 59409,
            d: 40237,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 12988,
            b: 20535,
            c: 54635,
            d: 58531,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 20.1,
            b: 40.07,
            c: 30.07,
            d: 41.49,
            indent: true
          },
          {
            label: "Pre-tax income",
            kind: "money",
            a: 13001,
            b: 21663,
            c: 53509,
            d: 60578
          },
          {
            label: "Income tax",
            kind: "money",
            a: 3141,
            b: 18954,
            c: 1028,
            d: 22888
          },
          {
            label: "Net income",
            kind: "money",
            a: 9860.0,
            b: 2709.0,
            c: 52481.0,
            d: 37690.0,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 3.83,
            b: 1.05,
            c: 20.44,
            d: 14.62
          }
        ]
      },
      {
        title: "Balance sheet",
        caption: "US$ millions.",
        labels: ["Sep 30, 2026", "Dec 31, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 11222,
            b: 35873
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 272386,
            b: 217243
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, year to date",
      caption: "US$ millions. Free cash flow is operating cash flow minus purchases of property and equipment.",
      columns: ["9M 2026", "9M 2025"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [96873, 79586],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-83055, -48308]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [13818, 31278],
          bold: true
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [0, -26248]
        },
        {
          label: "Dividends",
          kind: "money",
          cells: [-4060, -3986]
        }
      ]
    },
    standouts: [
      {
        title: "Margin has halved",
        text: "Q3 operating margin was 20.1% against 40.1%; for nine months it is 30.1% against 41.5%. Operating income is down 7% on revenue up 29%. R&D rose 48% to $59.4B in nine months and Q3 gross margin slipped from 82.0% to 79.3% as infrastructure costs rose."
      },
      {
        title: "Net income swings are mostly tax",
        text: "Q3 2025 net income of $2.7B was after an $18.95B tax charge on $21.7B of pre-tax income. Q1 2026 net income of $26.8B included a $5.0B tax benefit. Those do not show how the business performs. Pre-tax income fell 40% in Q3 and 12% over nine months."
      },
      {
        title: "Capex is eating the free cash flow",
        text: "Nine-month capital spending was $83.1B (+72%) against operating cash flow of $96.9B (+22%). Free cash flow fell 56% to $13.8B."
      },
      {
        title: "The balance sheet is being drawn on",
        text: "Buybacks went from $26.2B to zero and cash fell from $35.9B to $11.2B. The dividend continues ($4.1B). The company is keeping every dollar for the AI build-out."
      },
      {
        title: "Estimates are not reliable here",
        text: "EPS beat in six of seven quarters but missed in Q2 2026 by 13.9% and beat by 28.9% in Q3, a very wide range for a mega-cap."
      }
    ],
    limits: ["Revenue by app or by segment (Family of Apps, Reality Labs) was not available, so the Reality Labs losses are not isolated.", "Long-term debt was not tagged in the figures pulled, so net cash cannot be stated.", "EPS \"actual\" in the earnings calendar appears to be an adjusted figure; GAAP EPS from the filings is shown in the tables."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 632.54,
      marketCapB: 1616.9,
      pe: 21.4,
      high52: 779.82,
      low52: 520.26,
      buy: 65,
      hold: 6,
      sell: 1,
      targetLow: 600.0,
      targetMean: 842.47,
      targetHigh: 1050.0,
      targetsUpdated: "2026-11-04",
      next: {
        label: "Q4 2026",
        date: "2027-01-27",
        timing: "after the close",
        confirmed: false,
        estimate: 8.29,
        yearAgo: 8.88
      },
      history: [
        {
          label: "Q1 2025",
          date: "2025-04-30",
          estimate: 5.28,
          actual: 6.43
        },
        {
          label: "Q2 2025",
          date: "2025-07-30",
          estimate: 5.87,
          actual: 7.14
        },
        {
          label: "Q3 2025",
          date: "2025-10-29",
          estimate: 6.66,
          actual: 7.25
        },
        {
          label: "Q4 2025",
          date: "2026-01-28",
          estimate: 8.19,
          actual: 8.88
        },
        {
          label: "Q1 2026",
          date: "2026-04-29",
          estimate: 6.67,
          actual: 7.31
        },
        {
          label: "Q2 2026",
          date: "2026-07-29",
          estimate: 7.18,
          actual: 6.18
        },
        {
          label: "Q3 2026",
          date: "2026-10-21",
          estimate: 5.74,
          actual: 7.4
        }
      ],
      reading: [
        {
          title: "Cheap on earnings, with a catch",
          text: "At $633 the stock is 19% below its high, with a trailing P/E of 21.4 and a mean target of $842 (+33%); 65 of 72 analysts say buy. The earnings it is cheap on are those from before the margin dropped. If operating margin stays near 20%, the P/E looks higher."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $8.29 for Q4 2026 (Jan 27), 7% below the $8.88 of a year ago. Earnings are expected to fall year over year, the first time in the quarters on file, so the 2027 capex and expense guide will decide the stock."
        },
        {
          title: "The bet",
          text: "The spending only pays if AI lifts revenue growth well above 26%. With free cash flow down 56% and no buybacks, there is less cushion than a year ago."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "TSLA",
    name: "Tesla",
    slug: "tsla",
    fiscalNote: "Calendar fiscal year. Latest reported quarter is Q3 2026 (ended Sep 30, 2026); Q4 2026 is due Jan 27, 2027.",
    latestLabel: "Q3 2026",
    ytdLabel: "9M 2026",
    sources: "Q3 2026 10-Q, FY2025 10-K, the quarterly financials feed, and the earnings calendar.",
    headline: "Profit is shrinking while the valuation is the highest of the nine. Revenue has stayed between $95B and $104B since 2023, net income fell from $15.0B (FY2023) to $3.8B (FY2025), and the trailing P/E is 440. Capex has doubled and free cash flow is down 61%, so the price depends on autonomy and robotics that are not in the numbers yet.",
    quarters: [
      {
        label: "Q4 2023",
        periodEnd: "2023-12-31",
        revenue: 25167.0,
        netIncome: 7928.0,
        grossProfit: 4438.0
      },
      {
        label: "Q1 2024",
        periodEnd: "2024-03-31",
        revenue: 21301.0,
        netIncome: 1129.0,
        grossProfit: 3696.0
      },
      {
        label: "Q2 2024",
        periodEnd: "2024-06-30",
        revenue: 25500.0,
        netIncome: 1478.0,
        grossProfit: 4578.0
      },
      {
        label: "Q3 2024",
        periodEnd: "2024-09-30",
        revenue: 25182.0,
        netIncome: 2167.0,
        grossProfit: 4997.0
      },
      {
        label: "Q4 2024",
        periodEnd: "2024-12-31",
        revenue: 25707.0,
        netIncome: 2317.0,
        grossProfit: 4179.0
      },
      {
        label: "Q1 2025",
        periodEnd: "2025-03-31",
        revenue: 19335.0,
        netIncome: 409.0,
        grossProfit: 3153.0
      },
      {
        label: "Q2 2025",
        periodEnd: "2025-06-30",
        revenue: 22496.0,
        netIncome: 1172.0,
        grossProfit: 3878.0
      },
      {
        label: "Q3 2025",
        periodEnd: "2025-09-30",
        revenue: 28095.0,
        netIncome: 1373.0,
        grossProfit: 5054.0
      },
      {
        label: "Q4 2025",
        periodEnd: "2025-12-31",
        revenue: 24901.0,
        netIncome: 840.0,
        grossProfit: 5009.0
      },
      {
        label: "Q1 2026",
        periodEnd: "2026-03-31",
        revenue: 22387.0,
        netIncome: 477.0,
        grossProfit: 4720.0
      },
      {
        label: "Q2 2026",
        periodEnd: "2026-06-30",
        revenue: 28236.0,
        netIncome: 1114.0,
        grossProfit: 4751.0
      },
      {
        label: "Q3 2026",
        periodEnd: "2026-09-30",
        revenue: 28046.0,
        netIncome: 787.0,
        grossProfit: 5494.0
      }
    ],
    annual: [
      {
        label: "FY2021",
        periodEnd: "2021-12-31",
        revenue: 53823.0,
        netIncome: 5519.0
      },
      {
        label: "FY2022",
        periodEnd: "2022-12-31",
        revenue: 81462.0,
        netIncome: 12556.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-12-31",
        revenue: 96773.0,
        netIncome: 14997.0
      },
      {
        label: "FY2024",
        periodEnd: "2024-12-31",
        revenue: 97690.0,
        netIncome: 7091.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-12-31",
        revenue: 94827.0,
        netIncome: 3794.0
      }
    ],
    compare: [
      {
        title: "Income statement, latest quarter and year to date",
        caption: "US$ millions except per share.",
        labels: ["Q3 2026", "Q3 2025", "9M 2026", "9M 2025"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 28046.0,
            b: 28095.0,
            c: 78669.0,
            d: 69926.0,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 5494.0,
            b: 5054.0,
            c: 14965.0,
            d: 12085.0
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 19.59,
            b: 17.99,
            c: 19.02,
            d: 17.28,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 2761,
            b: 1630,
            c: 7078,
            d: 4628,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 718,
            b: 1624,
            c: 2057,
            d: 2946,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 2.56,
            b: 5.78,
            c: 2.61,
            d: 4.21,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 787.0,
            b: 1373.0,
            c: 2378.0,
            d: 2954.0,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 0.22,
            b: 0.39,
            c: 0.67,
            d: 0.84
          }
        ]
      },
      {
        title: "Balance sheet",
        caption: "US$ millions.",
        labels: ["Sep 30, 2026", "Dec 31, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 17853,
            b: 16513
          },
          {
            label: "Long-term debt",
            kind: "money",
            a: 7956,
            b: 6584
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 89289,
            b: 82137
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, year to date",
      caption: "US$ millions. Free cash flow is operating cash flow minus purchases of property and equipment.",
      columns: ["9M 2026", "9M 2025"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [14897, 10934],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-13014, -6134]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [1883, 4800],
          bold: true
        }
      ]
    },
    standouts: [
      {
        title: "Sales are flat",
        text: "Q3 revenue was $28.0B, level with $28.1B a year ago, and nine-month revenue is +12.5% only because the first half of 2025 was weak. Annual revenue was $97.7B in 2024 and $94.8B in 2025."
      },
      {
        title: "Margins up, profit down",
        text: "Gross margin improved to 19.6% from 18.0%, but operating income fell 56% to $718M in Q3 (2.6% margin against 5.8%) because R&D rose 69%. Net income of $0.8B in the quarter is 43% below last year."
      },
      {
        title: "Investment is doubling",
        text: "Nine-month capex was $13.0B against $6.1B and R&D $7.1B against $4.6B. Operating cash flow grew 36% to $14.9B, but free cash flow fell from $4.8B to $1.9B."
      },
      {
        title: "Strong balance sheet",
        text: "Cash of $17.9B against long-term debt of $8.0B and equity of $89.3B. The company can fund the build-out itself, unlike Amazon or SpaceX."
      },
      {
        title: "Adjusted beats hide GAAP weakness",
        text: "The calendar shows a $0.48 \"actual\" against $0.40 estimated in Q3, a 20% beat, while GAAP EPS was $0.22, down from $0.39. Over seven quarters, beats and misses have been about even (4 beats, 2 misses, 1 in line)."
      }
    ],
    limits: ["Deliveries, vehicle versus energy versus services revenue, regulatory credits and autonomy or robotaxi metrics were not in the data. The valuation story rests on items that are not in these figures.", "EPS \"actual\" in the earnings calendar is an adjusted figure and differs from GAAP EPS in the 10-Q.", "Annual figures cover only through FY2025; there is no full-year 2026 yet."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 413.75,
      marketCapB: 1635.5,
      pe: 440.0,
      high52: 498.83,
      low52: 297.38,
      buy: 25,
      hold: 23,
      sell: 3,
      targetLow: 230.0,
      targetMean: 431.0,
      targetHigh: 600.0,
      targetsUpdated: "2026-12-01",
      next: {
        label: "Q4 2026",
        date: "2027-01-27",
        timing: "after the close",
        confirmed: false,
        estimate: 0.45,
        yearAgo: 0.5
      },
      history: [
        {
          label: "Q1 2025",
          date: "2025-04-22",
          estimate: 0.41,
          actual: 0.27
        },
        {
          label: "Q2 2025",
          date: "2025-07-23",
          estimate: 0.35,
          actual: 0.4
        },
        {
          label: "Q3 2025",
          date: "2025-10-22",
          estimate: 0.5,
          actual: 0.5
        },
        {
          label: "Q4 2025",
          date: "2026-01-28",
          estimate: 0.4,
          actual: 0.5
        },
        {
          label: "Q1 2026",
          date: "2026-04-22",
          estimate: 0.3,
          actual: 0.41
        },
        {
          label: "Q2 2026",
          date: "2026-07-22",
          estimate: 0.44,
          actual: 0.33
        },
        {
          label: "Q3 2026",
          date: "2026-10-21",
          estimate: 0.4,
          actual: 0.48
        }
      ],
      reading: [
        {
          title: "Priced on the future, not on earnings",
          text: "Market value is $1.64 trillion on $3.2B of trailing-twelve-month net income (P/E 440). The mean target of $431 is only 4% above the $414 price, and ratings are split: 25 buy, 23 hold, 3 sell. Targets range from $230 to $600."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $0.45 for Q4 2026 (Jan 27), 10% below the $0.50 of a year ago, so earnings are expected to fall again. Vehicle margins, the capex plan and measurable revenue from autonomy are what could move the stock."
        },
        {
          title: "The risk",
          text: "Capex and R&D are rising while profit falls. If the new businesses take longer to show revenue, the multiple has no earnings floor."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "ANT",
    name: "Anthropic",
    slug: "ant",
    fiscalNote: "Newly public: the IPO prospectus was filed on Nov 19, 2026. No quarterly results have been reported as a public company; the first report is expected Feb 23, 2027 (not yet confirmed).",
    latestLabel: "None reported",
    ytdLabel: "None reported",
    sources: "Market quote, analyst ratings and the earnings calendar. The financials feed and SEC tagged figures returned no data for ANT.",
    headline: "There are no reported financials to analyse yet. The prospectus carries no tagged figures in the data source, so this page shows market and analyst data only: a $1.41 trillion valuation, a negative trailing P/E and negative book value, and a first earnings report in late February.",
    quarters: [],
    annual: [],
    compare: [],
    cashFlow: {
      title: "Cash flow",
      caption: "Not available. Read the S-1 / prospectus directly for revenue, losses, cash burn and compute commitments.",
      columns: [],
      rows: []
    },
    standouts: [
      {
        title: "Negative earnings and negative book value",
        text: "The data source shows a price-to-earnings of -11.6 and a price-to-book of -9.4. Earnings are negative, and a negative book value usually means accumulated losses exceed the capital counted as equity (convertible preferred shares are often carried outside equity before an IPO). This is an inference from the ratios, not from a balance sheet."
      },
      {
        title: "Early trading range is wide",
        text: "The price is $105.71, with a range of $73.85 to $115.10 since listing, so the stock has moved about 56% from its low to its high since listing. Average daily volume is about 330 million shares."
      },
      {
        title: "Analysts are positive but dispersed",
        text: "16 buy, 3 hold and no sell ratings. Price targets run from $90 to $300 with a mean of $143.35 (+36%). A $90 floor is below the current price and a $300 high is almost three times it."
      },
      {
        title: "The first estimate is for a profit",
        text: "Consensus for the quarter due Feb 23, 2027 is +$0.09 per share, even though the trailing figure is negative. The data does not say whether the estimate is GAAP or adjusted, or whether it reflects a change in the business, so treat it with care."
      },
      {
        title: "Link to Amazon",
        text: "Amazon's reported Q2 and nine-month non-operating gains are consistent with the revaluation of its holding in this company, though the filing detail was not pulled. If so, ANT's valuation directly feeds Amazon's reported net income."
      }
    ],
    limits: ["No revenue, income, cash flow or balance sheet figures were available for ANT. Nothing on this page is from company financial statements.", "The analysis of negative book value and the Amazon link are inferences; confirm them against the prospectus.", "Market data and analyst targets are a snapshot as of Nov 30, 2026."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 105.71,
      marketCapB: 1413.0,
      pe: -11.6,
      high52: 115.1,
      low52: 73.85,
      buy: 16,
      hold: 3,
      sell: 0,
      targetLow: 90.0,
      targetMean: 143.35,
      targetHigh: 300.0,
      targetsUpdated: null,
      next: {
        label: "Q4 2026",
        date: "2027-02-23",
        timing: "before the open",
        confirmed: false,
        estimate: 0.09,
        yearAgo: null
      },
      history: [],
      reading: [
        {
          title: "Valuation with no earnings to anchor it",
          text: "At $1.41 trillion the stock is valued on growth expectations alone. Without reported revenue or cash burn there is no way, from this data, to say what multiple of sales that is."
        },
        {
          title: "What the first report has to show",
          text: "Revenue growth and gross margin on running models, cash burn versus raised capital, and the size of compute commitments. The estimate of +$0.09 per share sets a surprisingly low bar if it is accurate."
        },
        {
          title: "Treat early price moves carefully",
          text: "A new listing with a very wide range and heavy volume tends to settle only after lock-up expiries and the first one or two earnings reports."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  },
  {
    symbol: "AAPL",
    name: "Apple",
    slug: "aapl",
    fiscalNote: "Fiscal year ends late September. FY2026 ended Sep 26, 2026 and is fully reported; Q1 FY2027 is due Jan 28, 2027.",
    latestLabel: "Q4 FY2026",
    ytdLabel: "FY2026",
    sources: "FY2026 10-K, the quarterly and annual financials feed, and the earnings calendar.",
    headline: "The steadiest of the nine, and the most fully priced. FY2026 revenue rose 15% to $478.8B and net income 18% to $132.2B, with record cash flow. At $352 the stock is 2% below its high, at 39.9 times earnings, and slightly above the average analyst target.",
    quarters: [
      {
        label: "Q1 FY24",
        periodEnd: "2023-12-30",
        revenue: 119575.0,
        netIncome: 33916.0,
        grossProfit: 54855.0
      },
      {
        label: "Q2 FY24",
        periodEnd: "2024-03-30",
        revenue: 90753.0,
        netIncome: 23636.0,
        grossProfit: 42271.0
      },
      {
        label: "Q3 FY24",
        periodEnd: "2024-06-29",
        revenue: 85777.0,
        netIncome: 21448.0,
        grossProfit: 39678.0
      },
      {
        label: "Q4 FY24",
        periodEnd: "2024-09-28",
        revenue: 94930.0,
        netIncome: 14736.0,
        grossProfit: 43879.0
      },
      {
        label: "Q1 FY25",
        periodEnd: "2024-12-28",
        revenue: 124300.0,
        netIncome: 36330.0,
        grossProfit: 58275.0
      },
      {
        label: "Q2 FY25",
        periodEnd: "2025-03-29",
        revenue: 95359.0,
        netIncome: 24780.0,
        grossProfit: 44867.0
      },
      {
        label: "Q3 FY25",
        periodEnd: "2025-06-28",
        revenue: 94036.0,
        netIncome: 23434.0,
        grossProfit: 43718.0
      },
      {
        label: "Q4 FY25",
        periodEnd: "2025-09-27",
        revenue: 102466.0,
        netIncome: 27466.0,
        grossProfit: 48341.0
      },
      {
        label: "Q1 FY26",
        periodEnd: "2025-12-27",
        revenue: 143756.0,
        netIncome: 42097.0,
        grossProfit: 69231.0
      },
      {
        label: "Q2 FY26",
        periodEnd: "2026-03-28",
        revenue: 111184.0,
        netIncome: 29578.0,
        grossProfit: 54781.0
      },
      {
        label: "Q3 FY26",
        periodEnd: "2026-06-27",
        revenue: 109417.0,
        netIncome: 29789.0,
        grossProfit: 54770.0
      },
      {
        label: "Q4 FY26",
        periodEnd: "2026-09-26",
        revenue: 114477.0,
        netIncome: 30711.0,
        grossProfit: 54820.0
      }
    ],
    annual: [
      {
        label: "FY2022",
        periodEnd: "2022-09-24",
        revenue: 394328.0,
        netIncome: 99803.0
      },
      {
        label: "FY2023",
        periodEnd: "2023-09-30",
        revenue: 383285.0,
        netIncome: 96995.0
      },
      {
        label: "FY2024",
        periodEnd: "2024-09-28",
        revenue: 391035.0,
        netIncome: 93736.0
      },
      {
        label: "FY2025",
        periodEnd: "2025-09-27",
        revenue: 416161.0,
        netIncome: 112010.0
      },
      {
        label: "FY2026",
        periodEnd: "2026-09-26",
        revenue: 478834.0,
        netIncome: 132175.0
      }
    ],
    compare: [
      {
        title: "Income statement, fiscal year",
        caption: "US$ millions except per share. Gross profit is the sum of the four quarters in the feed.",
        labels: ["FY2026", "FY2025", "FY2025", "FY2024"],
        rows: [
          {
            label: "Revenue",
            kind: "money",
            a: 478834.0,
            b: 416161.0,
            c: 416161.0,
            d: 391035.0,
            bold: true
          },
          {
            label: "Gross profit",
            kind: "money",
            a: 233602.0,
            b: 195201.0,
            c: 195201.0,
            d: 180683.0
          },
          {
            label: "Gross margin",
            kind: "pct",
            a: 48.79,
            b: 46.91,
            c: 46.91,
            d: 46.21,
            indent: true
          },
          {
            label: "Research and development",
            kind: "money",
            a: 45765,
            b: 34550,
            c: 34550,
            d: 31370,
            indent: true
          },
          {
            label: "Operating income",
            kind: "money",
            a: 158063,
            b: 133050,
            c: 133050,
            d: 123216,
            bold: true
          },
          {
            label: "Operating margin",
            kind: "pct",
            a: 33.01,
            b: 31.97,
            c: 31.97,
            d: 31.51,
            indent: true
          },
          {
            label: "Net income",
            kind: "money",
            a: 132175.0,
            b: 112010.0,
            c: 112010.0,
            d: 93736.0,
            bold: true
          },
          {
            label: "Diluted EPS (GAAP)",
            kind: "eps",
            a: 8.98,
            b: 7.46,
            c: 7.46,
            d: 6.08
          }
        ]
      },
      {
        title: "Balance sheet at year end",
        caption: "US$ millions.",
        labels: ["Sep 26, 2026", "Sep 27, 2025", "", ""],
        rows: [
          {
            label: "Cash and equivalents",
            kind: "money",
            a: 36305,
            b: 35934
          },
          {
            label: "Long-term debt",
            kind: "money",
            a: 78114,
            b: 90678
          },
          {
            label: "Stockholders' equity",
            kind: "money",
            a: 112093,
            b: 73733
          }
        ]
      }
    ],
    cashFlow: {
      title: "Cash flow, fiscal year",
      caption: "US$ millions. Free cash flow is operating cash flow minus purchases of property and equipment.",
      columns: ["FY2026", "FY2025", "FY2024"],
      rows: [
        {
          label: "Operating cash flow",
          kind: "money",
          cells: [145097, 111482, 118254],
          bold: true
        },
        {
          label: "Capital spending",
          kind: "money",
          cells: [-9041, -12715, -9447]
        },
        {
          label: "Free cash flow",
          kind: "money",
          cells: [136056, 98767, 108807],
          bold: true
        },
        {
          label: "Share buybacks",
          kind: "money",
          cells: [-86390, -90711, -94949]
        },
        {
          label: "Dividends",
          kind: "money",
          cells: [-15721, -15421, -15234]
        }
      ]
    },
    standouts: [
      {
        title: "A growth step-up after years of flat sales",
        text: "Revenue was $383B in FY2023 and $391B in FY2024, then $416B and $479B. FY2022 to FY2024 were flat at $383-394B; the last two years grew 6% and 15%. Net income grew 18% and EPS 20% to $8.98 on buybacks."
      },
      {
        title: "Margins are rising",
        text: "Gross margin rose to 48.8% from 46.9% and operating margin to 33.0% from 32.0%, even with R&D up 32% to $45.8B."
      },
      {
        title: "The cash machine",
        text: "Free cash flow was $136.1B, up 38%, because capex fell 29% to $9.0B. Buybacks and dividends took $102.1B, 75% of free cash flow. Debt fell 14% to $78.1B; cash is $36.3B."
      },
      {
        title: "Not part of the AI spending race",
        text: "Apple's capex is $9.0B, against $175.7B (nine months) for Amazon and $83.1B for Meta. That keeps cash flow high, but it is a bet that it can rely on partners and on-device AI rather than owning the infrastructure."
      },
      {
        title: "Never missed",
        text: "EPS beat estimates in all seven quarters on file, by 1% to 11% (about 6% in the latest). Reliable, but small, which is why the beat rarely moves the stock."
      }
    ],
    limits: ["Product lines (iPhone, services, wearables) and regional sales were not in the data, so the source of the growth step-up cannot be split.", "Management guidance was not available; projections are consensus EPS and analyst targets only.", "Quarterly net income comes from the financials feed; operating income, R&D, EPS and cash flow come from the FY2026 10-K."],
    outlook: {
      asOf: "Nov 30, 2026 close",
      price: 352.39,
      marketCapB: 5121.0,
      pe: 39.9,
      high52: 360.83,
      low52: 243.42,
      buy: 29,
      hold: 13,
      sell: 7,
      targetLow: 250.0,
      targetMean: 348.52,
      targetHigh: 425.0,
      targetsUpdated: "2026-11-07",
      next: {
        label: "Q1 FY27",
        date: "2027-01-28",
        timing: "after the close",
        confirmed: false,
        estimate: 2.92,
        yearAgo: 2.84
      },
      history: [
        {
          label: "Q2 FY25",
          date: "2025-05-01",
          estimate: 1.63,
          actual: 1.65
        },
        {
          label: "Q3 FY25",
          date: "2025-07-31",
          estimate: 1.42,
          actual: 1.57
        },
        {
          label: "Q4 FY25",
          date: "2025-10-30",
          estimate: 1.75,
          actual: 1.85
        },
        {
          label: "Q1 FY26",
          date: "2026-01-29",
          estimate: 2.66,
          actual: 2.84
        },
        {
          label: "Q2 FY26",
          date: "2026-04-30",
          estimate: 1.94,
          actual: 2.01
        },
        {
          label: "Q3 FY26",
          date: "2026-07-30",
          estimate: 1.89,
          actual: 2.02
        },
        {
          label: "Q4 FY26",
          date: "2026-11-02",
          estimate: 1.98,
          actual: 2.1
        }
      ],
      reading: [
        {
          title: "Fully priced",
          text: "At $352 the stock is 39.9 times trailing EPS, 2% below its $361 high, and 1% above the mean target of $348.52. Of 49 analysts, 29 say buy, 13 hold and 7 sell, the highest share of sell ratings of the nine. For a company that grew about 5% a year until recently, the multiple assumes the 15% growth lasts."
        },
        {
          title: "What the next report has to show",
          text: "Consensus is $2.92 for Q1 FY27 (Jan 28), up only 3% from $2.84 a year ago, so analysts expect growth to slow from 12% in Q4 FY26. That quarter includes the holiday season. A beat is likely, as in all seven past quarters."
        },
        {
          title: "What could change it",
          text: "Upside: services or AI features lifting growth above 10%. Downside: a return to 5% growth, which at this multiple would put the price at risk of moving toward the lowest target ($250)."
        }
      ]
    },
    pulledOn: "Nov 30, 2026"
  }
];
