package com.soulh.controller;

import com.soulh.dto.ChatMessageRequest;
import com.soulh.model.Message;
import com.soulh.model.User;
import com.soulh.service.MessageService;
import com.soulh.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

import java.security.Principal;

/**
 * ChatController - Handles real-time messaging via STOMP over WebSockets.
 */
@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatController {

    private final MessageService messageService;
    private final UserService userService;

    /**
     * Handles messages sent to /app/chat.sendMessage
     * Principal is automatically populated by Spring Security if the session is authenticated.
     */
    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload ChatMessageRequest request, Principal principal) {
        if (principal == null) {
            log.warn("Unauthorized attempt to send message via WebSocket.");
            return;
        }

        String senderEmail = principal.getName();
        User sender = userService.getByEmail(senderEmail);
        User receiver = userService.getById(request.getReceiverId());

        log.info("WebSocket Message: {} -> {} : {}", sender.getName(), receiver.getName(), request.getContent());

        // messageService.sendMessage already broadcasts via SimpMessagingTemplate
        messageService.sendMessage(sender, receiver, request.getContent());
    }
}
