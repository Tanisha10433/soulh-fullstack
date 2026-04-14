package com.soulh.controller;

import com.soulh.model.User;
import com.soulh.service.CommunityService;
import com.soulh.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/communities")
@CrossOrigin
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(communityService.getAllCommunities());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return ResponseEntity.ok(communityService.getCommunity(id));
    }

    @GetMapping("/{id}/posts")
    public ResponseEntity<?> getPosts(@PathVariable Long id) {
        return ResponseEntity.ok(communityService.getCommunityPosts(id));
    }

    @PostMapping("/{id}/posts")
    public ResponseEntity<?> createPost(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails ud,
            @RequestBody Map<String, String> body) {
        User author = userService.getByEmail(ud.getUsername());
        return ResponseEntity.ok(communityService.createPost(id, author, body.get("content"), body.get("imageUrl")));
    }

    @PostMapping("/posts/{postId}/comments")
    public ResponseEntity<?> addComment(
            @PathVariable Long postId,
            @AuthenticationPrincipal UserDetails ud,
            @RequestBody Map<String, String> body) {
        User author = userService.getByEmail(ud.getUsername());
        return ResponseEntity.ok(communityService.addComment(postId, author, body.get("content")));
    }

    @GetMapping("/posts/{postId}/comments")
    public ResponseEntity<?> getComments(@PathVariable Long postId) {
        return ResponseEntity.ok(communityService.getPostComments(postId));
    }
}
