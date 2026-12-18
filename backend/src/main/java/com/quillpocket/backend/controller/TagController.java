package com.quillpocket.backend.controller;

import com.quillpocket.backend.dto.tag.TagDTO;
import com.quillpocket.backend.dto.tag.TagResponseDTO;
import com.quillpocket.backend.entity.Tag;
import com.quillpocket.backend.service.TagService;
import com.quillpocket.backend.utils.HttpResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/tags")
public class TagController {

    @Autowired
    private TagService tagService;

    @GetMapping
    public ResponseEntity<HttpResponse> getTags(
            @RequestHeader(value = "Authorization", defaultValue = "") String token) {
        List<TagResponseDTO> tags = tagService.getTags(token);
        HttpResponse response = new HttpResponse(HttpStatus.OK.value(), "Tags retrieved successfully", tags);
        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @PostMapping
    public ResponseEntity<HttpResponse> createTag(
            @RequestHeader(value = "Authorization", defaultValue = "") String token,
            @Valid @RequestBody TagDTO tagDTO) {
        Tag tag = tagService.createTag(token, tagDTO.getName());
        HttpResponse response = new HttpResponse(HttpStatus.OK.value(), "Tag created successfully", tag);
        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @PutMapping("/{tagId}")
    public HttpResponse renameTag(@RequestHeader("Authorization") String token, @PathVariable UUID tagId,
                                  @Valid @RequestBody TagDTO dto) throws Exception {
        return new HttpResponse(200, "Tag renamed", tagService.renameTag(token, tagId, dto.getName()));
    }

    @DeleteMapping("/{tagId}")
    public ResponseEntity<HttpResponse> deleteTag(
            @RequestHeader(value = "Authorization", defaultValue = "") String token,
            @PathVariable UUID tagId) throws Exception {
        tagService.deleteTag(token, tagId);
        HttpResponse response = new HttpResponse(HttpStatus.OK.value(), "Tag deleted and removed from notes and tasks successfully");
        return new ResponseEntity<>(response, HttpStatus.OK);
    }
}
