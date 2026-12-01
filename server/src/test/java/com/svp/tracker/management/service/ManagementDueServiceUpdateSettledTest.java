package com.svp.tracker.management.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.repository.BankingTransactionRepository;
import com.svp.tracker.management.domain.ManagementDueItem;
import com.svp.tracker.management.domain.ManagementDueOccurrence;
import com.svp.tracker.management.domain.ManagementDueSide;
import com.svp.tracker.management.dto.ManagementDueItemWriteRequest;
import com.svp.tracker.management.repository.ManagementDueCategoryRepository;
import com.svp.tracker.management.repository.ManagementDueItemRepository;
import com.svp.tracker.management.repository.ManagementDueOccurrenceRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/** Editing an existing due item can now mark it paid / received (or undo it) in the same save. */
class ManagementDueServiceUpdateSettledTest {

    private static final long OWNER = 7L;
    private static final long ITEM_ID = 11L;

    private ManagementDueItemRepository items;
    private ManagementDueOccurrenceRepository occurrences;
    private ManagementDueService service;
    private ManagementDueItem item;

    @BeforeEach
    void setUp() {
        items = mock(ManagementDueItemRepository.class);
        occurrences = mock(ManagementDueOccurrenceRepository.class);
        CurrentUserService currentUser = mock(CurrentUserService.class);
        when(currentUser.requireUserId()).thenReturn(OWNER);
        service = new ManagementDueService(
                items,
                occurrences,
                mock(ManagementDueCategoryRepository.class),
                mock(BankingTransactionRepository.class),
                currentUser);
        item = new ManagementDueItem();
        item.setId(ITEM_ID);
        item.setOwnerUserId(OWNER);
        item.setSide(ManagementDueSide.RECEIVABLE);
        item.setCounterparty("Chase");
        item.setRecurring(true);
        item.setDayOfMonth(21);
        item.setAmountOverride(new BigDecimal("0.01"));
        item.setActive(true);
        when(items.findByIdAndOwnerUserId(ITEM_ID, OWNER)).thenReturn(Optional.of(item));
        when(items.save(any(ManagementDueItem.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private ManagementDueItemWriteRequest request(Boolean settled) {
        return request(settled, new BigDecimal("0.01"));
    }

    private ManagementDueItemWriteRequest request(Boolean settled, BigDecimal amount) {
        return new ManagementDueItemWriteRequest(
                "RECEIVABLE", "Chase", true, 21, null, amount, "saving's a/c", 2026, 11, null, settled);
    }

    @Test
    void settledTrueMarksTheMonthReceived() {
        when(occurrences.findByItem_IdAndYearAndMonth(ITEM_ID, 2026, 11)).thenReturn(Optional.empty());
        service.update(ITEM_ID, request(true));
        ArgumentCaptor<ManagementDueOccurrence> saved = ArgumentCaptor.forClass(ManagementDueOccurrence.class);
        verify(occurrences).save(saved.capture());
        assertTrue(saved.getValue().isSettled());
        assertEquals(2026, saved.getValue().getYear());
        assertEquals(11, saved.getValue().getMonth());
        assertEquals(0, new BigDecimal("0.01").compareTo(saved.getValue().getSettledAmount()));
    }

    @Test
    void settledFalseUndoesAnExistingReceived() {
        ManagementDueOccurrence occ = settledOccurrence();
        when(occurrences.findByItem_IdAndYearAndMonth(ITEM_ID, 2026, 11)).thenReturn(Optional.of(occ));
        service.update(ITEM_ID, request(false));
        assertFalse(occ.isSettled());
        assertNull(occ.getSettledAmount());
        assertNull(occ.getSettledAt());
        verify(occurrences, atLeastOnce()).save(occ);
    }

    @Test
    void settledTrueOnAnAlreadySettledMonthKeepsItsDate() {
        // No amount on the item, so the existing "re-stamp settled amount" step does not run either.
        item.setAmountOverride(null);
        ManagementDueOccurrence occ = settledOccurrence();
        Instant before = occ.getSettledAt();
        when(occurrences.findByItem_IdAndYearAndMonth(ITEM_ID, 2026, 11)).thenReturn(Optional.of(occ));
        service.update(ITEM_ID, request(true, null));
        assertTrue(occ.isSettled());
        assertEquals(before, occ.getSettledAt());
    }

    @Test
    void settledNullLeavesPaymentStateAlone() {
        service.update(ITEM_ID, request(null));
        verify(occurrences, never()).save(any(ManagementDueOccurrence.class));
    }

    @Test
    void settledFalseWithNothingSettledCreatesNoRow() {
        when(occurrences.findByItem_IdAndYearAndMonth(ITEM_ID, 2026, 11)).thenReturn(Optional.empty());
        service.update(ITEM_ID, request(false));
        verify(occurrences, never()).save(any(ManagementDueOccurrence.class));
    }

    private ManagementDueOccurrence settledOccurrence() {
        ManagementDueOccurrence occ = new ManagementDueOccurrence();
        occ.setItem(item);
        occ.setOwnerUserId(OWNER);
        occ.setYear(2026);
        occ.setMonth(11);
        occ.setSettled(true);
        occ.setSettledAmount(new BigDecimal("0.01"));
        occ.setSettledAt(Instant.parse("2026-11-21T15:00:00Z"));
        return occ;
    }
}
