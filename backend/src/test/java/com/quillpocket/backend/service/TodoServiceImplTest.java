package com.quillpocket.backend.service;

import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.enums.TodoStatus;
import com.quillpocket.backend.repository.TodoJpaRepo;
import com.quillpocket.backend.utils.JwtUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TodoServiceImplTest {
    @Mock TodoJpaRepo todos;
    @Mock JwtUtil jwt;
    @InjectMocks TodoServiceImpl service;

    @Test
    void partialUpdatePreservesStatusAndTagsUnlessExplicitlyProvided() throws Exception {
        Todo saved = new Todo();
        saved.setUserId("owner");
        saved.setTodoId(UUID.randomUUID());
        saved.setStatus(TodoStatus.COMPLETED);
        saved.setTags(List.of("work"));
        when(jwt.extractUserId("token")).thenReturn("owner");
        when(todos.findById(saved.getTodoId())).thenReturn(Optional.of(saved));

        Todo patch = new Todo();
        patch.setTodoId(saved.getTodoId());
        patch.setTitle("Renamed");
        service.updateTodo("token", patch);
        assertEquals("Renamed", saved.getTitle());
        assertEquals(TodoStatus.COMPLETED, saved.getStatus());
        assertEquals(List.of("work"), saved.getTags());

        patch.setTags(List.of());
        patch.setStatus(TodoStatus.ACTIVE);
        service.updateTodo("token", patch);
        assertEquals(List.of(), saved.getTags());
        assertEquals(TodoStatus.ACTIVE, saved.getStatus());
    }
}
