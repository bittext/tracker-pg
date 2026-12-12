package com.svp.tracker.finance.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.svp.tracker.finance.dto.RhPredictOddsContractDto;
import com.svp.tracker.finance.dto.RhPredictOddsDto;
import com.svp.tracker.finance.dto.RhPredictOddsRequest;
import com.svp.tracker.finance.service.Btc15Service;
import com.svp.tracker.finance.service.RhPredictNoteService;
import com.svp.tracker.finance.service.RhPredictOddsService;
import com.svp.tracker.finance.service.RhPredictRowNoteService;
import com.svp.tracker.finance.service.RhPredictService;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class RhPredictControllerOddsTest {

    private RhPredictOddsService odds;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        odds = mock(RhPredictOddsService.class);
        RhPredictController controller = new RhPredictController(
                mock(RhPredictService.class),
                mock(Btc15Service.class),
                mock(RhPredictNoteService.class),
                mock(RhPredictRowNoteService.class),
                odds);
        mvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    private static RhPredictOddsDto sample() {
        RhPredictOddsContractDto c = new RhPredictOddsContractDto(
                "above", 48000.0, null, null, 0.39, 0.38, 0.40, 39.0, 61.0, 30.0, null, 0.08, -0.1,
                "BUY_YES", 0.08, 0.02, 10.0, 32);
        return new RhPredictOddsDto(47431.0, "2026-12-12T17:00-05:00", 17.9, 1.0, 1999, 332, List.of(c), "note");
    }

    @Test
    void bindsRepeatedContractsAndDefaults() throws Exception {
        when(odds.load(any())).thenReturn(sample());

        mvc.perform(get("/api/markets/predict/odds")
                        .param("c", "above:48000:30")
                        .param("c", "between:46800-48000:35")
                        .param("bankroll", "500")
                        .param("fee", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.spot").value(47431.0))
                .andExpect(jsonPath("$.contracts[0].verdict").value("BUY_YES"));

        ArgumentCaptor<RhPredictOddsRequest> captured = ArgumentCaptor.forClass(RhPredictOddsRequest.class);
        verify(odds).load(captured.capture());
        RhPredictOddsRequest req = captured.getValue();
        assertEquals(2, req.contracts().size());
        assertEquals(48000.0, req.contracts().get(0).strike());
        assertEquals(30.0, req.contracts().get(0).yesPriceCents());
        assertEquals(46800.0, req.contracts().get(1).low());
        assertEquals(500.0, req.bankroll());
        assertEquals(1.0, req.feeCents());
        assertEquals(5.0, req.minEdgeCents());
        assertEquals(17, req.settleHourEt());
        assertEquals(0.02, req.maxFraction());
        assertEquals(1.0, req.volMultiplier());
    }

    @Test
    void malformedContractIsABadRequest() throws Exception {
        mvc.perform(get("/api/markets/predict/odds").param("c", "sideways:1"))
                .andExpect(status().isBadRequest());
    }
}
