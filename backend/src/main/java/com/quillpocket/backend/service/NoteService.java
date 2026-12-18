package com.quillpocket.backend.service;

import com.quillpocket.backend.entity.Note;
import com.quillpocket.backend.repository.NoteRepository;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Safelist;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class NoteService {
    private final NoteRepository notes;
    private final TagCatalog catalog;
    private static final Safelist SAFE = Safelist.none()
            .addTags("p","br","strong","em","u","s","h1","h2","h3","ul","ol","li",
                    "blockquote","pre","code","a","label","span","div","input","hr")
            .addAttributes("ul","data-type").addAttributes("li","data-type","data-checked")
            .addAttributes("ol","start").addAttributes("input","checked")
            .addEnforcedAttribute("input","type","checkbox")
            .addAttributes("a","href").addProtocols("a","href","https","http","mailto");

    public record Draft(@NotNull UUID noteId, @NotNull @Size(max = 255) String title,
                        @NotNull @Size(max = 100000) String body, @NotNull Boolean pinned,
                        @PositiveOrZero Long revision,
                        @Size(max = 20) List<@NotBlank @Size(max = 30) String> tags,
                        @Size(max = 1500000) String html,
                        @Pattern(regexp = "default|lavender|sage|sand|rose|sky") String color) {
        public Draft(UUID id, String title, String body, Boolean pinned, Long revision, List<String> tags) {
            this(id, title, body, pinned, revision, tags, null, null);
        }
    }
    public enum Collection { ACTIVE, ARCHIVE, TRASH }
    public enum Order { MODIFIED, CREATED, OLDEST, TITLE }
    public record Search(@NotNull Collection collection, @NotNull Order sort, @Min(0) @Max(1000000) int page,
                         @NotNull @Size(max=255) String term, @NotNull @Size(max=128) String tag,
                         boolean includeTags) {}
    public record Results(List<NoteRepository.Preview> items, boolean more, List<String> tags,
                          List<String> suggestions) {}
    public static class Conflict extends RuntimeException {}

    public List<Note> list(String userId) {
        return notes.findAllByUserIdAndCollectionOrderByPinnedDescUpdatedAtDesc(userId, "ACTIVE");
    }

    public Note get(String userId, UUID id) {
        return notes.findByNoteIdAndUserId(id, userId).orElseThrow(Conflict::new);
    }

    public Results search(String userId, Search search) {
        Sort order = switch (search.sort()) {
            case MODIFIED -> Sort.by("updatedAt").descending();
            case CREATED -> Sort.by("createdAt").descending();
            case OLDEST -> Sort.by("createdAt");
            case TITLE -> Sort.by(Sort.Order.asc("title").ignoreCase());
        };
        var page = PageRequest.of(search.page(), 36, Sort.by("pinned").descending().and(order).and(Sort.by("noteId")));
        var collection = search.collection().name();
        var slice = notes.browse(userId, collection, search.term().strip().replaceFirst("^#", "").toLowerCase(Locale.ROOT),
                TagCatalog.normalize(search.tag()), page);
        // Filters span every page of this collection. The picker can also attach
        // tags from tasks and other collections, even before their first use here.
        var tags = search.includeTags() ? notes.collectionTagIndexes(userId, collection).stream()
                .flatMap(String::lines).map(TagCatalog::normalize).filter(t -> !t.isEmpty())
                .distinct().sorted().toList() : null;
        return new Results(slice.getContent(), slice.hasNext(), tags,
                search.includeTags() ? catalog.suggestions(userId) : null);
    }

    @Transactional
    public Note save(String userId, Draft draft) {
        Note note = notes.findByNoteIdAndUserId(draft.noteId(), userId).orElseGet(() -> {
            if (draft.revision() != null) throw new Conflict();
            return new Note(draft.noteId(), userId);
        });
        if ("TRASH".equals(note.getCollection())) throw new Conflict();
        var tags = draft.tags() == null ? note.getTags() : draft.tags().stream()
                .map(TagCatalog::normalize).filter(tag -> !tag.isEmpty()).distinct().toList();
        String color = draft.color() == null ? note.getColor() : draft.color();
        // Old clients may change metadata without sending formatting.
        String html = draft.html() == null ? (draft.body().equals(note.getBody()) ? note.getHtml() : null)
                : Jsoup.clean(draft.html(), "", SAFE, new Document.OutputSettings().prettyPrint(false));
        // A legacy client may echo a previously fetched rich document alongside edited plain text.
        if (!draft.body().equals(note.getBody()) && Objects.equals(html, note.getHtml())) html = null;
        // Retries after a lost acknowledgment are idempotent, including creation.
        if (draft.title().equals(note.getTitle()) && draft.body().equals(note.getBody())
                && draft.pinned() == note.isPinned() && tags.equals(note.getTags())
                && Objects.equals(color, note.getColor()) && Objects.equals(html, note.getHtml())) return note;
        if (!Objects.equals(note.getRevision(), draft.revision())) throw new Conflict();
        if (!tags.isEmpty() && !tags.equals(note.getTags())) catalog.include(userId, tags);
        note.edit(draft.title(), draft.body(), draft.pinned(), tags, html, color);
        return notes.saveAndFlush(note);
    }

    @Transactional
    public void delete(String userId, UUID id, long revision) {
        move(userId, id, revision, Collection.TRASH);
    }

    @Transactional
    public void move(String userId, UUID id, long revision, Collection target) {
        Note note = get(userId, id);
        if (!Objects.equals(note.getRevision(), revision)) throw new Conflict();
        note.moveTo(target.name());
    }

    @Transactional
    public void purge(String userId, UUID id, long revision) {
        Note note = get(userId, id);
        if (!Objects.equals(note.getRevision(), revision) || !"TRASH".equals(note.getCollection())) throw new Conflict();
        notes.delete(note);
    }
}
