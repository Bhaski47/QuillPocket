package com.quillpocket.backend.service;

import com.quillpocket.backend.entity.Note;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.exception.InvalidCredentialException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface TodoService {

    record MoveToNoteRequest(
            UUID todoId,
            UUID noteId,
            String title,
            String description,
            LocalDateTime fromDate,
            LocalDateTime toDate,
            List<String> tags,
            Boolean includeSchedule
    ) {}

    List<Todo> getTodo(String token, String status, String order);

    void addTodo(String token,Todo todo) throws InvalidCredentialException,Exception;

    void deleteTodo(String token,String todoId) throws Exception;

    void updateTodo(String token, Todo todo) throws Exception;

    List<Todo> searchTodo(String token, String query, String status, String order) throws Exception;

    Note moveToNote(String token, MoveToNoteRequest request) throws Exception;

}
