package com.quillpocket.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.quillpocket.backend.dto.user.CreateUserDTO;
import com.quillpocket.backend.dto.user.UpdateUserDTO;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.enums.TodoStatus;
import com.quillpocket.backend.service.NoteService;
import com.quillpocket.backend.service.NoteService.Draft;
import com.quillpocket.backend.service.TagService;
import com.quillpocket.backend.service.TodoService;
import com.quillpocket.backend.service.UserService;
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
    @Autowired NoteService notes;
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
    void privateNotePreferencesAndTagsDoNotAffectTasks() {
        assertFalse(users.getUserDetails(token).isNoteAutosave());
        UpdateUserDTO settings = new UpdateUserDTO();
        settings.setNoteAutosave(true);
        users.updateUserDetails(token, settings);
        assertTrue(users.getUserDetails(token).isNoteAutosave());
        assertFalse(mapper.valueToTree(users.userProfileById(username)).has("noteAutosave"));

        tags.createTag(token, "work");
        var id = UUID.randomUUID();
        var saved = notes.save(users.getUserDetails(token).getUserId().toString(),
                new Draft(id, "Plan", "", false, null, List.of(" Work ", "#work", "ideas")));
        assertEquals(List.of("work", "ideas"), saved.getTags());
        var owner = saved.getUserId();
        var pinned = notes.save(owner, new Draft(id, "Plan", "", true, saved.getRevision(), null));
        assertEquals(List.of("work", "ideas"), pinned.getTags());
        assertEquals(0, tags.getTags(token).getFirst().getTodoCount());
        assertEquals(0, users.userProfileById(username).activeTodoCount());
        assertTrue(notes.save(owner, new Draft(id, "Plan", "", true, pinned.getRevision(), List.of())).getTags().isEmpty());
    }

    @Test
    void catalogAndChecklistSurviveEdits() throws Exception {
        var owner = users.getUserDetails(token).getUserId().toString();
        var id = UUID.randomUUID();
        var html = "<ul data-type='taskList'><li data-checked='true'><div><p>Done</p>"
                + "<ul><li data-checked='false'><div><p>Next</p></div></li></ul></div></li></ul>";
        notes.save(owner, new Draft(id, "List", "Done\nNext", false, null, List.of("#Home  Office"), html, null));
        Todo task = new Todo();
        task.setTitle("Desk");
        task.setTags(List.of("home office", "Home   Office", "office"));
        todos.addTodo(token, task);
        var search = new NoteService.Search(NoteService.Collection.ACTIVE, NoteService.Order.TITLE, 0, "", "", true);
        var results = notes.search(owner, search);
        assertEquals(List.of("home office"), results.tags());
        assertEquals(List.of("home office", "office"), results.suggestions());
        assertTrue(notes.search(UUID.randomUUID().toString(), search).tags().isEmpty());
        var card = mapper.valueToTree(results.items().getFirst());
        assertEquals("[[0,4]]", card.get("checkedRanges").toString());
        assertFalse(card.has("checklistHtml"));
        var tag = tags.getTags(token).getFirst();
        assertEquals(1, tag.getNoteCount());
        assertEquals(1, tag.getTodoCount());
        tags.renameTag(token, tag.getTagId(), "Work");
        assertEquals(List.of("work"), notes.get(owner, id).getTags());
        assertEquals(List.of("work", "office"), todos.getTodo(token, "ALL", null).getFirst().getTags());
        tags.deleteTag(token, tag.getTagId());
        assertTrue(notes.get(owner, id).getTags().isEmpty());
        assertTrue(notes.search(owner, search).tags().isEmpty());
        assertEquals(List.of("office"), notes.search(owner, search).suggestions());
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
