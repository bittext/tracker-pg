package com.svp.tracker.finance.service;

import java.util.List;

/** Where the odds panel reads BTC prices. Swappable so tests need no network. */
public interface RhPredictOddsFeed {

    /** Hourly closes, oldest first. */
    List<Double> hourlyCloses();

    /** Latest BTC-USD trade price. */
    double spot();
}
