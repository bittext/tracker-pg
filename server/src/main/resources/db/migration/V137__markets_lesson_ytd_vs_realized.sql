-- Lesson: why Robinhood "YTD realized" can be larger than "YTD" (Individual account 3370, read Nov 29 2026).

INSERT INTO markets_lesson (owner_user_id, topic, question, summary, takeaways, report_key, lesson_date, created_at, updated_at)
SELECT DISTINCT s.owner_user_id,
       'YTD realized ($191.8k) was $51.6k higher than YTD ($140.2k): realized counts only closed trades',
       'How is the YTD less than the YTD realized? Dig deeper and explain how it is possible with my account. (Screenshot: Individual investing $20,480.03, YTD $140,177.38, YTD realized $191,814.01.)',
       'YTD realized is the sum of closed stock, option and crypto trades: 266 trades adding to exactly $191,814.01. It is not the account profit. The $51,637 gap to YTD is partly explained by data from the account: 714 closed Predict (event contract) trades from Oct 4 to Nov 23 lost $19,445, which the realized figure leaves out; the 10 open MRNA calls are $568 under water; and 2026 stock fees were $460. That is $20,474. The other $31,163 could not be attributed because the available data has no transfer ledger, dividends, interest, margin interest or portfolio-value history. Gains carried over from 2025 were ruled out: no option closed in 2026 was opened in 2025.',
       E'Treat YTD realized as a count of closed trades only. It ignores open positions, Predict trades, fees and interest.\nPredict (event contract) trades are in the account but not in the realized figure: 714 closed trades lost $19,445 between Oct 4 and Nov 23.\nOpen positions are not in realized either: the 10 MRNA calls expiring Dec 11 cost $20,118 and were worth $19,550.\nA realized total can be very large while the account is shrinking: $191.8k realized YTD sits next to a $154k fall in account value from Oct 25 to Nov 27 (see the Individual deep dive lesson).\nScore the account by change in value minus cash added, not by the realized column.\nWhen two Robinhood numbers disagree, pull the trade list behind each one and add it up before drawing a conclusion. Here the trade list matched the realized total to the cent.\nAbout $31.2k of the gap stays unexplained until the Jan 1 value, net deposits and fees and interest are taken from the statements.',
       'ytd-vs-realized',
       DATE '2026-11-29',
       now(),
       now()
FROM robinhood_rh_daily_snapshot s
WHERE s.account_suffix = '3370';
