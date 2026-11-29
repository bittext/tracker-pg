package com.svp.tracker.finance.controller;

import com.svp.tracker.finance.dto.MarketsLessonDto;
import com.svp.tracker.finance.dto.MarketsLessonWriteRequest;
import com.svp.tracker.finance.service.MarketsLessonService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Lessons from trading: a topic, the question behind it, a summary and takeaways. */
@RestController
@RequestMapping("/api/markets/lessons")
@RequiredArgsConstructor
public class MarketsLessonController {

    private final MarketsLessonService service;

    @GetMapping
    public List<MarketsLessonDto> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MarketsLessonDto create(@RequestBody MarketsLessonWriteRequest body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public MarketsLessonDto update(@PathVariable long id, @RequestBody MarketsLessonWriteRequest body) {
        return service.update(id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
