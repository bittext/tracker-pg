package com.svp.tracker.finance.controller;

import com.svp.tracker.finance.dto.MarketsPersonalAccountWriteDto;
import com.svp.tracker.finance.dto.MarketsPersonalMonthPageDto;
import com.svp.tracker.finance.dto.MarketsPersonalMonthWriteDto;
import com.svp.tracker.finance.service.MarketsPersonalAccountService;
import com.svp.tracker.finance.service.MarketsPersonalAccountService.ScreenshotFile;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/markets/personal-accounts")
@RequiredArgsConstructor
public class MarketsPersonalAccountController {

    private final MarketsPersonalAccountService service;

    @GetMapping
    public MarketsPersonalMonthPageDto load(@RequestParam int year, @RequestParam int month) {
        return service.load(year, month);
    }

    @PostMapping
    public MarketsPersonalMonthPageDto create(
            @RequestParam int year, @RequestParam int month, @RequestBody MarketsPersonalAccountWriteDto body) {
        return service.create(year, month, body);
    }

    @PutMapping("/{id}")
    public MarketsPersonalMonthPageDto update(
            @PathVariable long id,
            @RequestParam int year,
            @RequestParam int month,
            @RequestBody MarketsPersonalAccountWriteDto body) {
        return service.update(id, year, month, body);
    }

    @DeleteMapping("/{id}")
    public MarketsPersonalMonthPageDto archive(
            @PathVariable long id, @RequestParam int year, @RequestParam int month) {
        return service.archive(id, year, month);
    }

    @PutMapping("/{id}/months/{year}/{month}")
    public MarketsPersonalMonthPageDto saveMonth(
            @PathVariable long id,
            @PathVariable int year,
            @PathVariable int month,
            @RequestBody MarketsPersonalMonthWriteDto body) {
        return service.saveMonth(id, year, month, body);
    }

    @PostMapping("/{id}/months/{year}/{month}/read")
    public MarketsPersonalMonthPageDto readScreenshot(
            @PathVariable long id,
            @PathVariable int year,
            @PathVariable int month,
            @RequestParam(name = "asOf", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        return service.readScreenshot(id, year, month, asOf);
    }

    @PostMapping("/{id}/months/{year}/{month}/screenshot")
    public MarketsPersonalMonthPageDto saveScreenshot(
            @PathVariable long id,
            @PathVariable int year,
            @PathVariable int month,
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "contents", required = false) String contents,
            @RequestParam(name = "asOf", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        return service.saveScreenshot(id, year, month, file, contents, asOf);
    }

    @GetMapping("/{id}/months/{year}/{month}/screenshot")
    public ResponseEntity<byte[]> screenshot(
            @PathVariable long id,
            @PathVariable int year,
            @PathVariable int month,
            @RequestParam(name = "asOf", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        ScreenshotFile file = service.screenshot(id, year, month, asOf);
        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline()
                                .filename(file.filename(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .contentType(MediaType.parseMediaType(file.contentType()))
                .body(file.bytes());
    }
}
