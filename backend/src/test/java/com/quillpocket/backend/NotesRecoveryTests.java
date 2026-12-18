package com.quillpocket.backend;

import com.quillpocket.backend.dto.user.CreateUserDTO;
import com.quillpocket.backend.repository.OtpTokensRepo;
import com.quillpocket.backend.service.NoteService;
import com.quillpocket.backend.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(properties = "spring.mail.username=test@example.com")
@Transactional
class NotesRecoveryTests {
    @Autowired UserService users;
    @Autowired NoteService notes;
    @Autowired OtpTokensRepo tokens;
    @MockitoBean JavaMailSender mail;

    @Test
    void passwordRecoveryPreservesOwnershipAndAutosavePreference() throws Exception {
        var message = new JavaMailSenderImpl().createMimeMessage();
        when(mail.createMimeMessage()).thenReturn(message);
        var request = new CreateUserDTO();
        request.setUsername("reset" + UUID.randomUUID().toString().substring(0, 8));
        request.setEmail(request.getUsername() + "@example.com");
        request.setPassword(UUID.randomUUID().toString());
        var user = users.getUserDetails(users.registerUser(request));
        var id = UUID.randomUUID();
        notes.save(user.getUserId().toString(), new NoteService.Draft(id, "Private", "draft", false, null, null));
        users.sendOtp(request.getEmail());
        verify(mail).send(message);
        var code = tokens.findTopByEmailAndUsedFalseOrderByExpiresAtDesc(request.getEmail()).orElseThrow().getOtp();
        assertTrue(message.getSubject().contains(code));
        users.verifyOtp(request.getEmail(), code);
        String password = UUID.randomUUID().toString();
        users.verifyOtpAndResetPassword(request.getEmail(), code, password);
        var recovered = users.getUserDetails(users.loginUser(request.getEmail(), password));
        assertFalse(recovered.isNoteAutosave());
        assertEquals("draft", notes.get(recovered.getUserId().toString(), id).getBody());
        assertTrue(tokens.findTopByEmailAndUsedFalseOrderByExpiresAtDesc(request.getEmail()).isEmpty());
    }
}
