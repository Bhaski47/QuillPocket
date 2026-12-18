package com.quillpocket.backend.service;

import com.quillpocket.backend.entity.Tag;
import com.quillpocket.backend.repository.NoteRepository;
import com.quillpocket.backend.repository.TagJpaRepo;
import com.quillpocket.backend.repository.TodoJpaRepo;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.enums.TodoStatus;
import org.springframework.data.domain.Sort;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class TagCatalog {
    private final TagJpaRepo tags;
    private final NoteRepository notes;

    private final TodoJpaRepo todoJpaRepo;

    @org.springframework.beans.factory.annotation.Value("${spring.datasource.url}")
    private String databaseUrl;

    // MySQL JSON_TABLE is unavailable in the standalone H2 distribution.
    private Map<String, Long> localCounts(String userId) {
        Map<String, Long> counts = new HashMap<>();
        for (Todo task : todoJpaRepo.findByUserIdAndStatusIn(userId,
                List.of(TodoStatus.ACTIVE, TodoStatus.COMPLETED), Sort.unsorted())) {
            if (task.getTags() != null) task.getTags().stream().filter(Objects::nonNull)
                    .map(TagCatalog::normalize).distinct().forEach(t -> counts.merge(t, 1L, Long::sum));
        }
        return counts;
    }

    Map<String, Long> taskCounts(String userId) {
        return databaseUrl != null && databaseUrl.startsWith("jdbc:h2:")
                ? localCounts(userId) : todoJpaRepo.countByTag(userId).stream()
                .collect(Collectors.toMap(count -> TagCatalog.normalize(count.getTagName()), TodoJpaRepo.TagCount::getTotal, Long::sum));
    }

    static String normalize(String value) {
        return value.strip().replaceFirst("^#+", "").strip().replaceAll("(?U)\\s+", " ").toLowerCase(Locale.ROOT);
    }

    // Older clients stored tag names inline. Keep those associations and adopt
    // their names into the owner's catalog without rewriting note bodies.
    @Transactional
    public Map<String, Tag> include(String owner, Collection<String> names) {
        Map<String, Tag> catalog = new TreeMap<>();
        for (Tag tag : tags.findByUserIdOrderByNameAsc(owner)) {
            catalog.putIfAbsent(normalize(tag.getName()), tag);
        }
        for (String raw : names) {
            String name = normalize(raw);
            if (!name.isEmpty() && name.length() <= 100) {
                catalog.computeIfAbsent(name, key -> tags.save(new Tag(UUID.randomUUID(), owner, key)));
            }
        }
        return catalog;
    }

    public List<String> suggestions(String owner) {
        Set<String> names = new TreeSet<>();
        tags.findByUserIdOrderByNameAsc(owner).forEach(t -> names.add(normalize(t.getName())));
        notes.tagIndexes(owner).stream().flatMap(String::lines).map(TagCatalog::normalize)
                .filter(s -> !s.isBlank()).forEach(names::add);
        names.addAll(taskCounts(owner).keySet());
        names.remove("");
        return List.copyOf(names);
    }
}
