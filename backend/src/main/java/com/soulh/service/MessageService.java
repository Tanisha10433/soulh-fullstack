package com.soulh.service;

import com.soulh.model.Message;
import com.soulh.model.User;
import com.soulh.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * MessageService — Business logic for sending and retrieving messages.
 */
@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final ConnectionService connectionService;

    public List<Message> getConversation(User me, User other) {
        return messageRepository.findConversation(me, other);
    }

    public Message sendMessage(User sender, User receiver, String content) {
        // Enforce: can only chat if connected
        if (!connectionService.areConnected(sender, receiver)) {
            throw new RuntimeException("You must be connected with this user to send messages.");
        }
        if (content == null || content.isBlank()) {
            throw new RuntimeException("Message cannot be empty.");
        }
        return messageRepository.save(Message.builder()
                .sender(sender)
                .receiver(receiver)
                .content(content.trim())
                .build());
    }
}
