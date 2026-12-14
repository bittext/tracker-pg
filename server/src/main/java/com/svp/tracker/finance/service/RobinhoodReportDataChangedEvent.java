package com.svp.tracker.finance.service;

/** Published when data a cached Daily Tracker report is built from changes (for example a logged deposit). */
public record RobinhoodReportDataChangedEvent(long ownerUserId) {}
