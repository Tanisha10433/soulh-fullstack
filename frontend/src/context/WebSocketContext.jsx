import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth } from './AuthContext';

import { useToast } from './ToastContext';

const WebSocketContext = createContext(null);

export const useWebSocket = () => useContext(WebSocketContext);

export const WebSocketProvider = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stompClient, setStompClient] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user && !stompClient) {
      const socket = new SockJS('http://localhost:8080/ws');
      const client = new Client({
        webSocketFactory: () => socket,
        reconnectDelay: 5000,
      });

      client.onConnect = (frame) => {
        setIsConnected(true);
        
        // Global Notification Subscription
        client.subscribe('/user/queue/notifications', (msg) => {
          const notification = JSON.parse(msg.body);
          setNotifications(prev => [notification, ...prev]);
          setUnreadCount(c => c + 1);
          
          showToast(notification.message, notification.type === 'CONNECTION_REQUEST' ? 'info' : 'success');
        });
      };

      client.onStompError = (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
      };

      client.activate();
      setStompClient(client);

      return () => {
        if (client.active) {
          client.deactivate();
        }
      };
    }
  }, [user]);

  const value = {
    stompClient,
    isConnected,
    notifications,
    unreadCount,
    setUnreadCount,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};
