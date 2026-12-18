package com.quillpocket.backend.service;

import com.quillpocket.backend.dto.tag.TagResponseDTO;
import com.quillpocket.backend.entity.Tag;

import java.util.List;
import java.util.UUID;

public interface TagService {
    List<TagResponseDTO> getTags(String token);
    Tag createTag(String token, String rawName);
    Tag renameTag(String token, UUID tagId, String name) throws Exception;
    void deleteTag(String token, UUID tagId) throws Exception;
}
