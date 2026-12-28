import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import type { NotificationDto, RealtimeEvent } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || '/ws';

export function createStompClient(onConnectChange?: (connected: boolean) => void): Client {
  const client = new Client({
    webSocketFactory: () => new SockJS(WS_URL),
    reconnectDelay: 4000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => onConnectChange?.(true),
    onDisconnect: () => onConnectChange?.(false),
    onWebSocketClose: () => onConnectChange?.(false),
    onStompError: () => onConnectChange?.(false),
  });
  return client;
}

export function parseEvent(msg: IMessage): RealtimeEvent | null {
  try {
    return JSON.parse(msg.body) as RealtimeEvent;
  } catch {
    return null;
  }
}

export function parseNotification(msg: IMessage): NotificationDto | null {
  try {
    return JSON.parse(msg.body) as NotificationDto;
  } catch {
    return null;
  }
}
