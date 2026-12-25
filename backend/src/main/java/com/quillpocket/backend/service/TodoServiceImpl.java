package com.quillpocket.backend.service;

import com.quillpocket.backend.entity.Note;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.enums.TodoStatus;
import com.quillpocket.backend.exception.InvalidCredentialException;
import com.quillpocket.backend.repository.NoteRepository;
import com.quillpocket.backend.repository.TodoJpaRepo;
import com.quillpocket.backend.repository.UserJpaRepo;
import com.quillpocket.backend.utils.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class TodoServiceImpl implements TodoService {

    @Autowired
    private UserJpaRepo userJpaRepo;

    @Autowired
    private TodoJpaRepo todoJpaRepo;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private TagCatalog catalog;

    @Autowired
    private NoteRepository noteRepository;

    private static final DateTimeFormatter SCHEDULE_FORMAT =
            DateTimeFormatter.ofPattern("MMM d, yyyy, h:mm a", Locale.ENGLISH);

    @Override
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public void addTodo(String token,Todo todo) throws InvalidCredentialException,Exception {
        String userId = jwtUtil.extractUserId(token);
        userJpaRepo.findById(UUID.fromString(userId))
                .orElseThrow(()->new InvalidCredentialException("User Not Found"));
        try{
            todo.setUserId(userId);
            todo.setTodoId(UUID.randomUUID());
            // Apply defaults only on creation. Missing update fields must stay null.
            if (todo.getStatus() == null) {
                todo.setStatus(TodoStatus.ACTIVE);
            }
            todo.setTags(normalizeTags(todo.getTags()));
            if (!todo.getTags().isEmpty()) catalog.include(userId, todo.getTags());
            todoJpaRepo.save(todo);
        }
        catch(Exception e){
            throw new Exception("Error while adding todo");
        }
    }

    @Override
    public List<Todo> getTodo(String token, String status, String order) {
        String userId = jwtUtil.extractUserId(token);
        List<TodoStatus> statuses = resolveStatuses(status);
        Sort sort = resolveSort(order);
        return todoJpaRepo.findByUserIdAndStatusIn(userId, statuses, sort);
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void updateTodo(String token, Todo todo) throws Exception {
        if (todo == null || todo.getTodoId() == null) {
            throw new InvalidCredentialException("Todo ID is required");
        }
        String userId = jwtUtil.extractUserId(token);
        Todo existingTodo = todoJpaRepo.findById(todo.getTodoId())
                .orElseThrow(() -> new Exception("Todo Not Found"));
        if (!userId.equals(existingTodo.getUserId())) {
            throw new InvalidCredentialException("Unauthorized: You do not own this todo");
        }
        if (todo.getTitle() != null) {
            existingTodo.setTitle(todo.getTitle());
        }
        if (todo.getDescription() != null) {
            existingTodo.setDescription(todo.getDescription());
        }
        if (todo.getFromDate() != null) {
            existingTodo.setFromDate(todo.getFromDate());
        }
        if (todo.getToDate() != null) {
            existingTodo.setToDate(todo.getToDate());
        }
        if (todo.getStatus() != null) {
            existingTodo.setStatus(todo.getStatus());
        }
        if (todo.getTags() != null) {
            existingTodo.setTags(normalizeTags(todo.getTags()));
            if (!existingTodo.getTags().isEmpty()) catalog.include(userId, existingTodo.getTags());
        }
        todoJpaRepo.save(existingTodo);
    }

    private List<String> normalizeTags(List<String> tags) {
        if (tags == null) {
            return Collections.emptyList();
        }
        return tags.stream()
                .filter(Objects::nonNull)
                .map(TagCatalog::normalize)
                .filter(t -> !t.isEmpty())
                .distinct()
                .toList();
    }

    private List<TodoStatus> resolveStatuses(String status) {
        return switch (status != null ? status.toUpperCase() : "ALL") {
            case "PENDING", "ACTIVE" -> List.of(TodoStatus.ACTIVE);
            case "DONE", "COMPLETED" -> List.of(TodoStatus.COMPLETED);
            default -> List.of(TodoStatus.ACTIVE, TodoStatus.COMPLETED);
        };
    }

    private Sort resolveSort(String order) {
        // Defaults to DESC (newest first)
        if ("ASC".equalsIgnoreCase(order)) {
            return Sort.by(Sort.Direction.ASC, "fromDate");
        }
        return Sort.by(Sort.Direction.DESC, "fromDate");
    }

    @Override
    public List<Todo> searchTodo(String token, String todo, String status, String order) throws Exception {
        if (todo == null || todo.trim().isEmpty()) {
            return Collections.emptyList();
        }
        String userId = jwtUtil.extractUserId(token);
        List<TodoStatus> statuses = resolveStatuses(status);
        Sort sort = resolveSort(order);
        return todoJpaRepo.searchTodos(userId, todo.trim(), statuses, sort);
    }

    @Override
    public void deleteTodo(String token, String todoId) throws Exception {
        String userId = jwtUtil.extractUserId(token);
        Todo todo = todoJpaRepo.findById(UUID.fromString(todoId))
                .orElseThrow(() -> new Exception("Todo Not Found"));
        if (!userId.equals(todo.getUserId())) {
            throw new InvalidCredentialException("Unauthorized: You do not own this todo");
        }
        try {
            todo.setStatus(TodoStatus.REMOVED);
            if (!todo.getTags().isEmpty()) catalog.include(userId, todo.getTags());
            todoJpaRepo.save(todo);
        } catch (Exception e) {
            throw new Exception("Error while deleting todo");
        }
    }

    @Override
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public Note moveToNote(String token, MoveToNoteRequest request) throws Exception {
        if (request == null || request.todoId() == null || request.noteId() == null) {
            throw new IllegalArgumentException("Task ID and Note ID are required");
        }
        String userId = jwtUtil.extractUserId(token);

        // Idempotent retry safety: if a note with this client-generated ID already exists
        // for this owner, return it without creating a duplicate.
        Optional<Note> existingNote = noteRepository.findByNoteIdAndUserId(request.noteId(), userId);
        if (existingNote.isPresent()) {
            return existingNote.get();
        }

        Todo todo = todoJpaRepo.findByIdForUpdate(request.todoId())
                .orElseThrow(() -> new NoteService.Conflict());
        if (!userId.equals(todo.getUserId())) {
            throw new InvalidCredentialException("Unauthorized: You do not own this todo");
        }
        if (todo.getStatus() == TodoStatus.REMOVED) {
            throw new NoteService.Conflict();
        }

        String rawTitle = request.title() != null ? request.title() : todo.getTitle();
        String title = rawTitle == null ? "" : rawTitle.trim();
        if (title.isEmpty()) {
            throw new IllegalArgumentException("Title is required");
        }
        if (title.length() > 255) {
            title = title.substring(0, 255);
        }

        String description = request.description() != null
                ? request.description()
                : (todo.getDescription() != null ? todo.getDescription() : "");
        LocalDateTime fromDate = request.fromDate() != null ? request.fromDate() : todo.getFromDate();
        LocalDateTime toDate = request.toDate() != null ? request.toDate() : todo.getToDate();
        List<String> tags = normalizeTags(request.tags() != null ? request.tags() : todo.getTags());
        if (tags.size() > 20) {
            tags = tags.subList(0, 20);
        }

        StringBuilder bodyBuilder = new StringBuilder();
        String normalizedDesc = description.replace("\r\n", "\n").replace('\r', '\n');
        if (!normalizedDesc.isEmpty()) {
            bodyBuilder.append(normalizedDesc);
        }

        boolean shouldIncludeSchedule = request.includeSchedule() == null || request.includeSchedule();
        if (shouldIncludeSchedule) {
            String scheduleLine = formatSchedule(fromDate, toDate);
            if (!scheduleLine.isEmpty()) {
                if (bodyBuilder.length() > 0) {
                    bodyBuilder.append("\n\n");
                }
                bodyBuilder.append(scheduleLine);
            }
        }

        String body = bodyBuilder.toString();
        if (body.length() > 100000) {
            body = body.substring(0, 100000);
        }
        String html = body.isEmpty() ? null : toParagraphHtml(body);

        Note note = new Note(request.noteId(), userId);
        note.edit(title, body, false, tags, html, "default");
        Note saved = noteRepository.saveAndFlush(note);

        if (!tags.isEmpty()) {
            catalog.include(userId, tags);
        }

        todo.setStatus(TodoStatus.REMOVED);
        todoJpaRepo.saveAndFlush(todo);
        return saved;
    }

    private String formatSchedule(LocalDateTime fromDate, LocalDateTime toDate) {
        if (fromDate == null && toDate == null) return "";
        if (fromDate != null && toDate != null) {
            return "Schedule: " + fromDate.format(SCHEDULE_FORMAT) + " – " + toDate.format(SCHEDULE_FORMAT);
        }
        LocalDateTime single = fromDate != null ? fromDate : toDate;
        return "Due: " + single.format(SCHEDULE_FORMAT);
    }

    private String toParagraphHtml(String text) {
        String[] lines = text.split("\n", -1);
        StringBuilder html = new StringBuilder();
        for (String line : lines) {
            if (line.isEmpty()) {
                html.append("<p></p>");
            } else {
                html.append("<p>").append(HtmlUtils.htmlEscape(line)).append("</p>");
            }
        }
        return html.toString();
    }

}
