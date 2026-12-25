package com.quillpocket.backend;

import com.quillpocket.backend.dto.user.CreateUserDTO;
import com.quillpocket.backend.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class BackendApplicationTests {

    @Test
    @Transactional
    void authenticatesRegisteredUsers(@Autowired UserService users, @Autowired AuthenticationManager manager) {
        String username = "test" + UUID.randomUUID().toString().substring(0, 12);
        String password = UUID.randomUUID().toString();
        CreateUserDTO request = new CreateUserDTO();
        request.setUsername(username);
        request.setEmail(username + "@example.com");
        request.setPassword(password);
        users.registerUser(request);

        var result = manager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(username, password));
        assertTrue(result.isAuthenticated());
        assertEquals(username, result.getName());
        assertThrows(BadCredentialsException.class, () ->
                manager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(username, "wrong")));
    }

}
