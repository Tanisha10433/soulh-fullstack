package com.soulh.controller;

import com.soulh.model.Message;
import com.soulh.service.MessageService;
import com.soulh.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messages")
@CrossOrigin
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;
    private final UserService userService;

    @GetMapping("/conversation/{otherUserId}")
    public ResponseEntity<List<Message>> getConversation(
            @AuthenticationPrincipal UserDetails ud,
            @PathVariable Long otherUserId) {
        var me = userService.getByEmail(ud.getUsername());
        var other = userService.getById(otherUserId);
        return ResponseEntity.ok(messageService.getConversation(me, other));
    }

    @PostMapping("/send/{receiverId}")
    public ResponseEntity<Message> send(
            @AuthenticationPrincipal UserDetails ud,
            @PathVariable Long receiverId,
            @RequestBody Map<String, String> body) {
        var sender = userService.getByEmail(ud.getUsername());
        var receiver = userService.getById(receiverId);
        return ResponseEntity.ok(messageService.sendMessage(sender, receiver, body.get("content")));
    }
}
