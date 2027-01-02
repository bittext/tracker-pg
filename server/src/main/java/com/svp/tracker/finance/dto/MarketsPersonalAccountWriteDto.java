package com.svp.tracker.finance.dto;

public record MarketsPersonalAccountWriteDto(
        String side, String kind, String name, String institution, String last4, String notes) {}
