package com.quillpocket.backend.service;

import com.quillpocket.backend.dto.tag.TagResponseDTO;
import com.quillpocket.backend.entity.Tag;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.enums.TodoStatus;
import com.quillpocket.backend.exception.InvalidCredentialException;
import com.quillpocket.backend.repository.NoteRepository;
import com.quillpocket.backend.repository.TagJpaRepo;
import com.quillpocket.backend.repository.TodoJpaRepo;
import com.quillpocket.backend.utils.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class TagServiceImpl implements TagService {

    @Autowired
    private TagJpaRepo tagJpaRepo;

    @Autowired
    private TodoJpaRepo todoJpaRepo;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private NoteRepository notes;

    @Autowired
    private TagCatalog catalog;

    @Override
    @Transactional
    public List<TagResponseDTO> getTags(String token) {
        String userId = jwtUtil.extractUserId(token);
        Map<String, Long> tagCounts = catalog.taskCounts(userId);
        Map<String, Long> noteCounts = new HashMap<>();
        for (String index : notes.tagIndexes(userId)) {
            index.lines().map(TagCatalog::normalize).distinct().forEach(t -> noteCounts.merge(t, 1L, Long::sum));
        }
        Set<String> names = new HashSet<>(noteCounts.keySet());
        names.addAll(tagCounts.keySet());
        return catalog.include(userId, names).entrySet().stream().map(entry -> {
            String name = entry.getKey();
            Tag tag = entry.getValue();
            return new TagResponseDTO(tag.getTagId(), name, tagCounts.getOrDefault(name, 0L),
                    noteCounts.getOrDefault(name, 0L), tag.getCreatedAt());
        }).toList();
    }

    @Override
    @Transactional
    public Tag createTag(String token, String rawName) {
        String name = TagCatalog.normalize(Objects.requireNonNull(rawName));
        if (name.isEmpty() || name.length() > 30) throw new IllegalArgumentException("Invalid tag name");
        return catalog.include(jwtUtil.extractUserId(token), List.of(name)).get(name);
    }

    @Override
    @Transactional
    public Tag renameTag(String token, UUID tagId, String rawName) throws Exception {
        String owner = jwtUtil.extractUserId(token);
        Tag tag = owned(owner, tagId);
        String name = TagCatalog.normalize(rawName);
        if (name.isEmpty() || name.length() > 30) throw new IllegalArgumentException("Invalid tag name");
        if (name.equals(TagCatalog.normalize(tag.getName()))) return tag;
        if (catalog.suggestions(owner).contains(name)) throw new IllegalArgumentException("Tag already exists");
        replace(owner, TagCatalog.normalize(tag.getName()), name);
        tag.setName(name);
        return tag;
    }

    private Tag owned(String owner, UUID id) throws InvalidCredentialException {
        return tagJpaRepo.findByUserIdAndTagId(owner, id)
                .orElseThrow(() -> new InvalidCredentialException("Tag not found"));
    }

    @Override
    @Transactional
    public void deleteTag(String token, UUID tagId) throws Exception {
        String owner = jwtUtil.extractUserId(token);
        Tag tag = owned(owner, tagId);
        replace(owner, TagCatalog.normalize(tag.getName()), null);
        tagJpaRepo.delete(tag);
    }

    private List<String> updated(List<String> tags, String old, String next) {
        return tags.stream().filter(Objects::nonNull).map(TagCatalog::normalize)
                .map(t -> t.equals(old) ? next : t).filter(Objects::nonNull).distinct().toList();
    }

    private void replace(String userId, String tagName, String next) {
        for (var note : notes.taggedNotes(userId)) {
            if (note.getTags().stream().map(TagCatalog::normalize).anyMatch(tagName::equals)) {
                note.edit(note.getTitle(), note.getBody(), note.isPinned(), updated(note.getTags(), tagName, next),
                        note.getHtml(), note.getColor());
            }
        }
        List<Todo> userTodos = todoJpaRepo.findByUserIdAndStatusIn(
                userId,
                List.of(TodoStatus.ACTIVE, TodoStatus.COMPLETED, TodoStatus.REMOVED),
                Sort.unsorted()
        );

        List<Todo> modifiedTodos = new ArrayList<>();
        for (Todo todo : userTodos) {
            if (todo.getTags() != null && !todo.getTags().isEmpty()) {
                boolean changed = todo.getTags().stream().filter(Objects::nonNull).map(TagCatalog::normalize).anyMatch(tagName::equals);
                if (changed) {
                    todo.setTags(updated(todo.getTags(), tagName, next));
                    modifiedTodos.add(todo);
                }
            }
        }

        if (!modifiedTodos.isEmpty()) {
            todoJpaRepo.saveAll(modifiedTodos);
        }
    }
}
