package com.notequick.backend.controller;

import com.notequick.backend.service.NoteService;
import com.notequick.backend.utils.HttpResponse;
import com.notequick.backend.utils.JwtUtil;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/notes")
@RequiredArgsConstructor
public class NoteController {
    private final NoteService service;
    private final JwtUtil jwt;

    @GetMapping
    public HttpResponse list(@RequestHeader("Authorization") String token) {
        return new HttpResponse(200, "Notes loaded", service.list(jwt.extractUserId(token)));
    }

    @PutMapping
    public HttpResponse save(@RequestHeader("Authorization") String token,
                             @Valid @RequestBody NoteService.Draft draft) {
        return new HttpResponse(200, "Note saved", service.save(jwt.extractUserId(token), draft));
    }

    public record Removal(@NotNull UUID noteId, @NotNull @PositiveOrZero Long revision) {}

    @PostMapping("/delete")
    public HttpResponse delete(@RequestHeader("Authorization") String token,
                               @Valid @RequestBody Removal removal) {
        service.delete(jwt.extractUserId(token), removal.noteId(), removal.revision());
        return new HttpResponse(200, "Note deleted");
    }

    @ExceptionHandler({NoteService.Conflict.class, OptimisticLockingFailureException.class,
            DataIntegrityViolationException.class})
    @ResponseStatus(HttpStatus.CONFLICT)
    public HttpResponse conflict() {
        return new HttpResponse(409, "The note changed or is no longer available.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public HttpResponse invalid() {
        return new HttpResponse(400, "Invalid note");
    }
}
