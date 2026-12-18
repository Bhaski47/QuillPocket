package com.quillpocket.backend.dto.user;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Public allowlist. Contact details never belong in this response. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserDetailsDTO(long completedTodoCount, long removedTodoCount,
                             long activeTodoCount, String userName,
                             String name, String description) {}
