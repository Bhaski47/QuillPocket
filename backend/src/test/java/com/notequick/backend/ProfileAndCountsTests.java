package com.notequick.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notequick.backend.dto.user.CreateUserDTO;
import com.notequick.backend.dto.user.UpdateUserDTO;
import com.notequick.backend.entity.Todo;
import com.notequick.backend.enums.TodoStatus;
import com.notequick.backend.service.TagService;
import com.notequick.backend.service.TodoService;
import com.notequick.backend.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ProfileAndCountsTests {
    @Autowired UserService users;
    @Autowired TodoService todos;
    @Autowired TagService tags;
    @Autowired ObjectMapper mapper;
    String username;
    String token;

    @BeforeEach
    void register() {
        username = "test" + UUID.randomUUID().toString().substring(0, 12);
        CreateUserDTO request = new CreateUserDTO();
        request.setUsername(username);
        request.setEmail(username + "@example.com");
        request.setPassword(UUID.randomUUID().toString());
        token = users.registerUser(request);
    }

    @Test
    void privateByDefaultAndBlankClearsOnlySubmittedFields() {
        UpdateUserDTO edit = new UpdateUserDTO();
        edit.setCity("Delhi");
        edit.setName("Example");
        edit.setDescription("Sample bio");
        users.updateUserDetails(token, edit);
        var profile = mapper.valueToTree(users.userProfileById(username));
        assertFalse(profile.has("name"));
        assertFalse(profile.has("description"));
        assertFalse(profile.has("city"));
        assertFalse(profile.has("email"));

        edit = new UpdateUserDTO();
        edit.setShareProfile(true);
        edit.setCity("  ");
        users.updateUserDetails(token, edit);
        assertNull(users.getUserDetails(token).getCity());
        assertEquals("Example", users.userProfileById(username).name());
        assertEquals("Sample bio", users.userProfileById(username).description());
        edit.setShareProfile(false);
        users.updateUserDetails(token, edit);
        assertNull(users.userProfileById(username).name());
    }

    @Test
    void groupedCountsIncludeCompletedTasksAndExcludeRemovedTags() throws Exception {
        tags.createTag(token, "work");
        for (TodoStatus status : List.of(TodoStatus.ACTIVE, TodoStatus.COMPLETED, TodoStatus.REMOVED)) {
            Todo todo = new Todo();
            todo.setTitle("Sample");
            todo.setTags(List.of(" Work ", "work"));
            todo.setStatus(status);
            todos.addTodo(token, todo);
        }
        assertEquals(2, tags.getTags(token).getFirst().getTodoCount());
        var profile = users.userProfileById(username);
        assertEquals(1, profile.activeTodoCount());
        assertEquals(1, profile.completedTodoCount());
        assertEquals(1, profile.removedTodoCount());
    }
}
