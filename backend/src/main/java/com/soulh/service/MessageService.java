package com.soulh.service;

import com.soulh.model.Message;
import com.soulh.model.User;
import com.soulh.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import com.soulh.dto.MessageResponseDTO;
import com.soulh.dto.UserDTO;
import com.soulh.repository.UserRepository;
import java.util.stream.Collectors;
import java.util.List;

/**
 * MessageService — Business logic for sending and retrieving messages.
 */
@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final ConnectionService connectionService;
    private final org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;

    private final UserRepository userRepository;

    public List<MessageResponseDTO> getConversation(User me, User other) {
        return messageRepository.findBySenderIdAndReceiverIdOrReceiverIdAndSenderIdOrderBySentAtAsc(me.getId(), other.getId(), me.getId(), other.getId())
                .stream().map(this::mapMessageToDTO).collect(Collectors.toList());
    }

    public MessageResponseDTO sendMessage(User sender, User receiver, String content) {
        return sendMessage(sender, receiver, content, null);
    }

    public MessageResponseDTO sendMessage(User sender, User receiver, String content, String voiceUrl) {
        // Enforce: can only chat if connected
        if (!connectionService.areConnected(sender, receiver)) {
            throw new RuntimeException("You must be connected with this user to send messages.");
        }
        if ((content == null || content.isBlank()) && (voiceUrl == null || voiceUrl.isBlank())) {
            throw new RuntimeException("Message cannot be empty.");
        }
        
        Message msg = Message.builder()
                .senderId(sender.getId())
                .receiverId(receiver.getId())
                .content(content != null ? content.trim() : "🎙️ Voice Message")
                .voiceUrl(voiceUrl)
                .build();
        msg.onSend();
        Message saved = messageRepository.save(msg);

        MessageResponseDTO dto = mapMessageToDTO(saved);

        // Broadcast to receiver's private queue
        messagingTemplate.convertAndSendToUser(
            receiver.getId().toString(), 
            "/queue/messages", 
            dto
        );

        // Broadcast back to sender's private queue so their UI updates
        messagingTemplate.convertAndSendToUser(
            sender.getId().toString(), 
            "/queue/messages", 
            dto
        );

        return dto;
    }

    private MessageResponseDTO mapMessageToDTO(Message message) {
        User sender = userRepository.findById(message.getSenderId()).orElse(null);
        User receiver = userRepository.findById(message.getReceiverId()).orElse(null);

        UserDTO senderDTO = sender != null ? UserDTO.builder()
                .id(sender.getId()).name(sender.getName())
                .illnessCondition(sender.getIllnessCondition())
                .isVerified(sender.isVerified()).build() : null;

        UserDTO receiverDTO = receiver != null ? UserDTO.builder()
                .id(receiver.getId()).name(receiver.getName())
                .build() : null;

        return MessageResponseDTO.builder()
                .id(message.getId())
                .sender(senderDTO)
                .receiver(receiverDTO)
                .content(message.getContent())
                .voiceUrl(message.getVoiceUrl())
                .sentAt(message.getSentAt())
                .build();
    }
}
