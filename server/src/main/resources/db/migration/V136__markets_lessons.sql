-- Markets lessons: a topic, the question that prompted it, a short summary and takeaways.
-- report_key links a lesson to a full review page in the web app.

CREATE TABLE markets_lesson (
    id             BIGSERIAL PRIMARY KEY,
    owner_user_id  BIGINT NOT NULL REFERENCES auth_users (id),
    topic          VARCHAR(200) NOT NULL,
    question       TEXT NOT NULL DEFAULT '',
    summary        TEXT NOT NULL DEFAULT '',
    takeaways      TEXT NOT NULL DEFAULT '',
    report_key     VARCHAR(64),
    lesson_date    DATE NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL,
    updated_at     TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_markets_lesson_owner_date ON markets_lesson (owner_user_id, lesson_date DESC, id DESC);

-- First lesson: the Individual account deep dive (for every user that tracks the Individual account).
INSERT INTO markets_lesson (owner_user_id, topic, question, summary, takeaways, report_key, lesson_date, created_at, updated_at)
SELECT DISTINCT s.owner_user_id,
       'A leveraged MRVL position took the Individual account from $174.5k to $20.5k',
       'From Oct 25 till date, how did I lose all the amount? Do a deep dive and give me a daily run. (Context: how much did I have in the Individual account on 10/25? $174,548.94 at the 9 PM CT close.)',
       'Between the Oct 25 close ($174,549) and the Nov 27 close ($20,480) the Individual account fell $154,069 even though $21,750 of new cash was added, so about $175,800 was lost. On Oct 25 the account held 1,400 MRVL shares worth about $319k on roughly $175k of its own equity, borrowing about $144k. MRVL fell 45% from $246 on Oct 27 to $136 on Nov 19, and that one position explains $136,935 of the loss. Predict closes lost another $14,211, MRVL and MRNA call options $8,259, other stocks $3,325, and $13,089 could not be tied to a specific trade.',
       E'Position size drove the result: 1,400 shares ($319k) on $175k of equity is about 1.8 times leverage, so a 45% fall in MRVL cost about $150k.\nOn Nov 4 the account held $76.9k against $149.9k borrowed, about $2 borrowed for every $1 of its own.\nShares were cut only after the drop: 745 sold on Nov 5 near $142 and 990 sold on Nov 20 near $133.\nSelling and re-buying the whole position over Oct 25 to Oct 30 did not limit the loss: those days lost $13k, $19k, $29k and $14k.\nPredict lost $14.2k, mostly on Nov 13 ($4.7k) and Nov 20 ($10.3k), the same days the stock position was falling.\nAfter the stock position was sold, MRVL and MRNA call options lost another $8.3k by Nov 25.\nBefore sizing a position, decide the largest share of equity it may use, the most borrowing you will accept, and the loss at which you cut it.',
       'individual-deep-dive',
       DATE '2026-11-28',
       now(),
       now()
FROM robinhood_rh_daily_snapshot s
WHERE s.account_suffix = '3370';
