package com.soulh.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class MessageResponseDTO {
    private String id;
    private UserDTO sender;
    private UserDTO receiver;
    private String content;
    private String voiceUrl;
    private LocalDateTime sentAt;
}
