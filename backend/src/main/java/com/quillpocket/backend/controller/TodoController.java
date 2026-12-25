package com.quillpocket.backend.controller;

import com.quillpocket.backend.entity.Note;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.exception.InvalidCredentialException;
import com.quillpocket.backend.service.NoteService;
import com.quillpocket.backend.service.TodoService;
import com.quillpocket.backend.utils.HttpResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/todos")
public class TodoController {

    @Autowired
    private TodoService todoService;

    @PostMapping("/getTodos")
    public ResponseEntity<HttpResponse> getTodos(@RequestHeader(value = "Authorization", defaultValue = "") String token,
                                                   @RequestBody(required = false) Map<String, String> requestBody) {
        String status = (requestBody != null) ? requestBody.getOrDefault("status", "ALL") : "ALL";
        String order = (requestBody != null) ? requestBody.getOrDefault("order", "DESC") : "DESC";
        List<Todo> response = todoService.getTodo(token, status, order);
        HttpResponse httpResponse = new HttpResponse(HttpStatus.OK.value(), "Todo Acquired Successfully", response);
        return new ResponseEntity<>(httpResponse, HttpStatus.OK);
    }

    @PostMapping("/addTodo")
    public ResponseEntity<HttpResponse> addTodo(@RequestHeader(value = "Authorization", defaultValue = "") String token,
            @RequestBody Todo todo) throws InvalidCredentialException, Exception {
        todoService.addTodo(token, todo);
        HttpResponse http = new HttpResponse(HttpStatus.OK.value(), "Todo Added");
        return new ResponseEntity<>(http, HttpStatus.OK);
    }

    @PostMapping("/deleteTodo")
    public ResponseEntity<HttpResponse> deleteTodo(@RequestHeader(value = "Authorization", defaultValue = "") String token,
                                                @RequestBody HashMap<String, Object> map) throws Exception {
        todoService.deleteTodo(token, map.get("todoId").toString());
        HttpResponse http = new HttpResponse(HttpStatus.OK.value(), "Deleted Todo Task");
        return new ResponseEntity<>(http, HttpStatus.OK);
    }

    @PostMapping("/updateTodo")
    public ResponseEntity<HttpResponse> updateTodo(@RequestHeader(value = "Authorization", defaultValue = "") String token,
                                                   @RequestBody Todo todo) throws Exception {
        todoService.updateTodo(token, todo);
        HttpResponse http = new HttpResponse(HttpStatus.OK.value(), "Updated Todo Task");
        return new ResponseEntity<>(http, HttpStatus.OK);
    }

    @PostMapping("/searchTodo")
    public ResponseEntity<HttpResponse> searchTodo(@RequestHeader(value = "Authorization", defaultValue = "") String token,
                                                     @RequestBody Map<String, String> requestBody) throws Exception {
        String query = requestBody.getOrDefault("query", "");
        String status = requestBody.getOrDefault("status", "ALL");
        String order = requestBody.getOrDefault("order", "DESC");
        List<Todo> response = todoService.searchTodo(token, query, status, order);
        HttpResponse httpResponse = new HttpResponse(HttpStatus.OK.value(), "Search results acquired successfully", response);
        return new ResponseEntity<>(httpResponse, HttpStatus.OK);
    }

    @PostMapping("/moveToNote")
    public ResponseEntity<HttpResponse> moveToNote(
            @RequestHeader(value = "Authorization", defaultValue = "") String token,
            @RequestBody TodoService.MoveToNoteRequest request) throws Exception {
        Note note = todoService.moveToNote(token, request);
        HttpResponse httpResponse = new HttpResponse(HttpStatus.OK.value(), "Task moved to Notes", note);
        return new ResponseEntity<>(httpResponse, HttpStatus.OK);
    }

    @ExceptionHandler(NoteService.Conflict.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public HttpResponse conflict() {
        return new HttpResponse(HttpStatus.CONFLICT.value(), "Task is no longer available to move.");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public HttpResponse badRequest(IllegalArgumentException ex) {
        return new HttpResponse(HttpStatus.BAD_REQUEST.value(), ex.getMessage());
    }

}
