package com.soulh.controller;

import com.soulh.model.User;
import com.soulh.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@CrossOrigin
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ResponseEntity<User> getCurrentUser(@AuthenticationPrincipal UserDetails ud) {
        return ResponseEntity.ok(userService.getByEmail(ud.getUsername()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getById(id));
    }

    @GetMapping("/search")
    public ResponseEntity<List<User>> searchByCondition(@RequestParam String condition) {
        return ResponseEntity.ok(userService.searchByCondition(condition));
    }

    @PatchMapping("/me")
    public ResponseEntity<User> updateProfile(
            @AuthenticationPrincipal UserDetails ud,
            @RequestBody Map<String, Object> body) {
        String condition = (String) body.get("illnessCondition");
        boolean isPublic = body.containsKey("publicProfile") ? (Boolean) body.get("publicProfile") : true;
        return ResponseEntity.ok(userService.updateProfile(ud.getUsername(), condition, isPublic));
    }
}
