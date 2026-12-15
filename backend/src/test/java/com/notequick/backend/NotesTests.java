package com.notequick.backend;

import com.notequick.backend.service.NoteService;
import com.notequick.backend.service.NoteService.Draft;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class NotesTests {
    @Autowired NoteService notes;

    @Test
    void pinOrderIsolationRetriesAndDeletion() {
        String owner = UUID.randomUUID().toString();
        String other = UUID.randomUUID().toString();
        UUID id = UUID.randomUUID();
        Draft initial = new Draft(id, "", "First 📝", false, null, null);
        Long revision = notes.save(owner, initial).getRevision();
        assertEquals(revision, notes.save(owner, initial).getRevision());
        assertTrue(notes.list(other).isEmpty());
        Draft edit = new Draft(id, "Idea", "Revised", true, revision, null);
        assertThrows(NoteService.Conflict.class, () -> notes.save(other, edit));
        assertThrows(NoteService.Conflict.class, () -> notes.delete(other, id, revision));
        Long next = notes.save(owner, edit).getRevision();
        assertNotEquals(revision, next);
        assertThrows(NoteService.Conflict.class, () -> notes.save(owner, initial));
        assertThrows(NoteService.Conflict.class, () -> notes.delete(owner, id, revision));
        notes.save(owner, new Draft(UUID.randomUUID(), "Second", "", false, null, null));
        assertEquals(id, notes.list(owner).getFirst().getNoteId());
        notes.delete(owner, id, next);
        assertEquals(1, notes.list(owner).size());
        assertThrows(NoteService.Conflict.class, () -> notes.save(owner, edit));
    }
}
