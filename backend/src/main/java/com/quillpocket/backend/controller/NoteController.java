package com.quillpocket.backend.controller;

import com.quillpocket.backend.service.NoteService;
import com.quillpocket.backend.utils.HttpResponse;
import com.quillpocket.backend.utils.JwtUtil;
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

    public record Lookup(@NotNull UUID noteId) {}
    public record Move(@NotNull UUID noteId, @NotNull @PositiveOrZero Long revision,
                       @NotNull NoteService.Collection target) {}

    @PostMapping("/read")
    public HttpResponse read(@RequestHeader("Authorization") String token, @Valid @RequestBody Lookup lookup) {
        return new HttpResponse(200, "Note loaded", service.get(jwt.extractUserId(token), lookup.noteId()));
    }

    @PostMapping("/search")
    public HttpResponse search(@RequestHeader("Authorization") String token, @Valid @RequestBody NoteService.Search search) {
        return new HttpResponse(200, "Notes loaded", service.search(jwt.extractUserId(token), search));
    }

    @PostMapping("/move")
    public HttpResponse move(@RequestHeader("Authorization") String token, @Valid @RequestBody Move move) {
        service.move(jwt.extractUserId(token), move.noteId(), move.revision(), move.target());
        return new HttpResponse(200, "Note moved");
    }

    @PostMapping("/purge")
    public HttpResponse purge(@RequestHeader("Authorization") String token, @Valid @RequestBody Removal removal) {
        service.purge(jwt.extractUserId(token), removal.noteId(), removal.revision());
        return new HttpResponse(200, "Note permanently deleted");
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
