package com.svp.tracker.finance.controller;

import com.svp.tracker.finance.dto.Btc15DeskDto;
import com.svp.tracker.finance.dto.Btc15StreakDeskDto;
import com.svp.tracker.finance.dto.RhPredictCloseDto;
import com.svp.tracker.finance.dto.RhPredictCloseLabelRequest;
import com.svp.tracker.finance.dto.RhPredictDailyDto;
import com.svp.tracker.finance.dto.RhPredictDeskDto;
import com.svp.tracker.finance.dto.RhPredictNoteWriteRequest;
import com.svp.tracker.finance.dto.RhPredictNotesDeskDto;
import com.svp.tracker.finance.dto.RhPredictOddsDto;
import com.svp.tracker.finance.dto.RhPredictOddsRequest;
import com.svp.tracker.finance.dto.RhPredictOpenCostRequest;
import com.svp.tracker.finance.dto.RhPredictRowNoteRequest;
import com.svp.tracker.finance.service.Btc15Service;
import com.svp.tracker.finance.service.RhPredictNoteService;
import com.svp.tracker.finance.service.RhPredictOddsService;
import com.svp.tracker.finance.service.RhPredictRowNoteService;
import com.svp.tracker.finance.service.RhPredictService;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/markets/predict")
@RequiredArgsConstructor
@Slf4j
public class RhPredictController {

    private final RhPredictService predictService;
    private final Btc15Service btc15Service;
    private final RhPredictNoteService noteService;
    private final RhPredictRowNoteService rowNoteService;
    private final RhPredictOddsService oddsService;

    @GetMapping
    public RhPredictDeskDto load() {
        return predictService.loadForCurrentUser();
    }

    /** End-of-day (and live today) Central day cards for scrolling previous performance. */
    @GetMapping("/daily")
    public List<RhPredictDailyDto> daily() {
        return predictService.listDailyForCurrentUser();
    }

    /**
     * Odds for BTC "price at 5 PM ET" contracts. Read-only GET so a calculation is not audited as a trade.
     * {@code c} repeats: {@code above:48000:30}, {@code below:46500:15}, {@code between:46800-48000:35}
     * (price in cents is optional).
     */
    @GetMapping("/odds")
    public RhPredictOddsDto odds(
            @RequestParam(name = "c", required = false) List<String> contracts,
            @RequestParam(name = "date", required = false) LocalDate settleDate,
            @RequestParam(name = "hour", defaultValue = "17") int settleHourEt,
            @RequestParam(name = "fee", defaultValue = "0") double feeCents,
            @RequestParam(name = "minEdge", defaultValue = "5") double minEdgeCents,
            @RequestParam(name = "bankroll", required = false) Double bankroll,
            @RequestParam(name = "maxFraction", defaultValue = "0.02") double maxFraction,
            @RequestParam(name = "vol", defaultValue = "1") double volMultiplier) {
        List<RhPredictOddsRequest.Contract> parsed = new ArrayList<>();
        try {
            for (String text : contracts == null ? List.<String>of() : contracts) {
                parsed.add(RhPredictOddsRequest.parseContract(text));
            }
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage());
        }
        return oddsService.load(new RhPredictOddsRequest(
                parsed, settleDate, settleHourEt, feeCents, minEdgeCents, bankroll, maxFraction, volMultiplier));
    }

    @GetMapping("/btc-15")
    public Btc15DeskDto btc15(@RequestParam(name = "date", required = false) LocalDate date) {
        return btc15Service.load(date);
    }

    @GetMapping("/eth-15")
    public Btc15DeskDto eth15(@RequestParam(name = "date", required = false) LocalDate date) {
        return btc15Service.load(date, "KXETH15M", "ETH-USD");
    }

    @GetMapping("/doge-15")
    public Btc15DeskDto doge15(@RequestParam(name = "date", required = false) LocalDate date) {
        return btc15Service.load(date, "KXDOGE15M", "DOGE-USD");
    }

    @GetMapping("/sol-15")
    public Btc15DeskDto sol15(@RequestParam(name = "date", required = false) LocalDate date) {
        return btc15Service.load(date, "KXSOL15M", "SOL-USD");
    }

    @GetMapping("/streaks")
    public Btc15StreakDeskDto streaks(
            @RequestParam(name = "series", required = false) String series,
            @RequestParam(name = "from", required = false) LocalDate from,
            @RequestParam(name = "to", required = false) LocalDate to) {
        return btc15Service.streaks(series, from, to);
    }

    @PostMapping("/refresh")
    public RhPredictDeskDto refresh() {
        log.info("POST /api/markets/predict/refresh");
        return predictService.refreshForCurrentUser();
    }

    @PutMapping("/open-cost")
    public RhPredictDeskDto setOpenCost(@RequestBody RhPredictOpenCostRequest body) {
        return predictService.setOpenCost(body == null ? null : body.amount());
    }

    @PutMapping("/closes/{id}")
    public RhPredictCloseDto rename(@PathVariable long id, @RequestBody RhPredictCloseLabelRequest body) {
        return predictService.renameClose(id, body);
    }

    /** Brief notes pinned to single rows of the fresh-start tables, by row key. */
    @GetMapping("/row-notes")
    public Map<String, String> rowNotes() {
        return rowNoteService.load();
    }

    @PutMapping("/row-notes")
    public Map<String, String> saveRowNote(@RequestBody RhPredictRowNoteRequest body) {
        return rowNoteService.save(body == null ? null : body.key(), body == null ? null : body.body());
    }

    @GetMapping("/notes")
    public RhPredictNotesDeskDto notes() {
        return noteService.load();
    }

    @PostMapping("/notes")
    public RhPredictNotesDeskDto addNote(@RequestBody RhPredictNoteWriteRequest body) {
        return noteService.add(body == null ? null : body.body());
    }

    @DeleteMapping("/notes/{id}")
    public RhPredictNotesDeskDto deleteNote(@PathVariable long id) {
        return noteService.delete(id);
    }

    @PostMapping("/notes/feedback")
    public RhPredictNotesDeskDto noteFeedback() {
        return noteService.feedback();
    }

    @DeleteMapping("/notes/feedback")
    public RhPredictNotesDeskDto clearNoteFeedback() {
        return noteService.clearFeedback();
    }
}
