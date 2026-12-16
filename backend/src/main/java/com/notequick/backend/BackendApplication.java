package com.notequick.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class BackendApplication {

    public static void main(String[] args) {
        if (org.springframework.util.ClassUtils.isPresent("org.h2.Driver", BackendApplication.class.getClassLoader())) {
            LocalDatabase.configure();
        }
        var context = SpringApplication.run(BackendApplication.class, args);
        if (context.getEnvironment().getRequiredProperty("spring.datasource.url").startsWith("jdbc:h2:")) {
            var notes = context.getBean(com.notequick.backend.repository.NoteRepository.class);
            var batch = notes.findTop100ByCreatedAtIsNull();
            while (!batch.isEmpty()) {
                batch.forEach(com.notequick.backend.entity.Note::indexLegacyNote);
                notes.saveAllAndFlush(batch);
                batch = notes.findTop100ByCreatedAtIsNull();
            }
        }
    }

}
