package com.soulh.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocketConfig - Enables real-time chat via WebSockets.
 *
 * How it works:
 * - Frontend connects to /ws endpoint
 * - Messages are sent to /app/... routes (handled by @MessageMapping)
 * - Replies are broadcast to /topic/... routes (subscribed by frontend)
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOrigins("http://localhost:3000")
                .withSockJS(); // Fallback for browsers that don't support WebSockets
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue"); // Broker for outgoing messages
        config.setApplicationDestinationPrefixes("/app");  // Prefix for incoming messages
        config.setUserDestinationPrefix("/user"); // For private 1-on-1 messages
    }
}
