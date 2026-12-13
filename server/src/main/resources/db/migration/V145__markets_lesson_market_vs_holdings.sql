-- Lesson: the market against what was held for the Individual account (3370), Jun 28 to Dec 13 2026, built Dec 13 2026.

INSERT INTO markets_lesson (owner_user_id, topic, question, summary, takeaways, report_key, lesson_date, created_at, updated_at)
SELECT DISTINCT s.owner_user_id,
       'Market against holdings: profits came in rising or steady markets, big losses were sold near the low, and MRVL was never sold while it was up',
       'How was the market when profits were made against when losses were incurred? Do the analysis market-wise against the stocks held at the time. Did I sell the stocks because of margin calls or to cut losses, and did I make a bad decision by not selling when the stocks were up? (Individual account 3370, Jun 28 to Dec 13 2026.)',
       'The 11 profit weeks made $416,141 and the semiconductor index (SMH) averaged +0.8% in them; the 10 loss weeks lost $325,161 with SMH averaging -3.0% and the S&P 500 -0.9%. The weekly result and the SMH move correlate at only 0.24: Aug 17 made $111,511 while SMH fell 4.7%, and the weeks of Aug 31 and Sep 7 lost $106,414 while SMH rose. September lost money in a rising market because MRVL (Sep 2, -$78,399) and HOOD (Sep 10, -$55,109 in two sales) were sold near the lows and recovered. November was the semiconductor sell-off (SMH -14%, -17.8% in the week of Nov 16) on borrowed MRVL, which fell 34.8% against 22.5% for the sector. Of 23 days with a stock loss of $2,000 or more (-$508,268), 9 (-$299,245) were followed by a higher close 10 trading days later. No fill was a forced liquidation and only one sell order was a stop, but the equity cushion on MRVL fell from 56% to 34% by Nov 4 and was 30% to 31% on Nov 13, 14 and 19, so the November sales look like margin-pressure cuts; call notices are not in the data. MRVL was about $36,000 ahead at the Oct 28 close and had no exit; it was sold 39% lower. Selling winners early left an average 18% of 10-day upside but banked $391,356. Open positions are not included.',
       E'Profits came in rising or steady markets and losses in sharp semiconductor falls, but the market explains little: weekly correlation with SMH is only 0.24.\nThe weeks of Aug 31 and Sep 7 lost $106k while the market rose: MRVL and HOOD were sold near the day low and rebounded.\nNo order was a forced liquidation, but the MRVL equity cushion thinned from 56% to 30% and sales followed: treat it as margin pressure, and borrow nothing against one name.\nMRVL was up about $36k on Oct 28 with no stop; it was sold 39% lower. Set the exit before the buy: a stop near 8% to 10% below and half off at +10%.\nDo not buy after a spike (HOOD +16% in a day, MRVL near its high). Do not churn one name on a falling day. Cap semiconductors together at about 25% of the account; add no new stock in a week the sector is down 5%.\nKey steps are in the table at the end of the report. This is a review of past results, not advice. No orders were placed.',
       'market-vs-holdings',
       DATE '2026-12-13',
       now(),
       now()
FROM robinhood_rh_daily_snapshot s
WHERE s.account_suffix = '3370';

-- Correct the HOOD figure in the earlier lesson: the Sep 10 sales (3,767 and 1,545 shares) lost $55,109 together, not the single $39,102 closing.
UPDATE markets_lesson
SET summary = replace(summary, 'HOOD lost $39,102', 'HOOD lost $55,109 in two sales on Sep 10'),
    takeaways = replace(takeaways, 'HOOD added -$39,102', 'HOOD added -$55,109 (Sep 10)')
WHERE report_key = 'account-fall-review';
