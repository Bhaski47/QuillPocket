package com.quillpocket.backend;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.SecureRandom;
import java.util.Base64;

final class LocalDatabase {
    private LocalDatabase() {}

    static void configure() {
        Path dir = Path.of(System.getProperty("user.home"), ".notequick-local");
        Path key = dir.resolve("jwt.key");
        try {
            try {
                Files.createDirectories(dir, java.nio.file.attribute.PosixFilePermissions.asFileAttribute(
                        java.nio.file.attribute.PosixFilePermissions.fromString("rwx------")));
            } catch (UnsupportedOperationException unsupported) {
                Files.createDirectories(dir);
            }
            if (Files.notExists(key)) {
                byte[] bytes = new byte[32];
                new SecureRandom().nextBytes(bytes);
                Files.writeString(key, Base64.getEncoder().encodeToString(bytes), StandardOpenOption.CREATE_NEW);
            }
            System.setProperty("jwt.secret", Files.readString(key).strip());
        } catch (IOException error) {
            throw new IllegalStateException("Cannot initialize local storage", error);
        }
        System.setProperty("spring.config.location", "classpath:/embedded.properties");
        System.setProperty("server.address", "127.0.0.1");
        System.setProperty("spring.datasource.url", "jdbc:h2:~/.notequick-local/tasks;MODE=MySQL;DATABASE_TO_LOWER=TRUE");
        System.setProperty("spring.datasource.username", "sa");
        System.setProperty("spring.datasource.password", "");
        System.setProperty("spring.jpa.properties.hibernate.dialect", "org.hibernate.dialect.H2Dialect");
        System.setProperty("spring.jpa.hibernate.ddl-auto", "update");
        System.setProperty("spring.mail.host", "127.0.0.1");
        System.setProperty("spring.mail.port", "1");
        System.setProperty("spring.mail.username", "");
        System.setProperty("spring.mail.password", "");
    }
}
