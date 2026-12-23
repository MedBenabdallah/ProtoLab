import { useState, useEffect, useRef, useCallback } from 'react';
import { WSClientMessage, WSServerMessage } from '../types/websocket';

interface UseWebSocketOptions {
  url?: string;
  onMessage?: (message: WSServerMessage) => void;
}

export function useWebSocket({
  url = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000/ws',
  onMessage
}: UseWebSocketOptions = {}) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      try {
        const ws = new WebSocket(url);
        socketRef.current = ws;

        ws.onopen = () => {
          if (disposed) {
            ws.close();
            return;
          }
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          if (disposed) return;
          try {
            const msg = JSON.parse(event.data) as WSServerMessage;
            onMessageRef.current?.(msg);
          } catch (err) {
            console.error('[WebSocket] Failed to parse message:', err);
          }
        };

        ws.onclose = () => {
          if (disposed) return;
          setIsConnected(false);
          if (socketRef.current === ws) {
            socketRef.current = null;
          }
          reconnectTimeoutRef.current = setTimeout(connect, 2000);
        };

        ws.onerror = (err) => {
          if (disposed) return;
          console.warn('[WebSocket] Connection error:', err);
          ws.close();
        };
      } catch (err) {
        if (disposed) return;
        console.warn('[WebSocket] Init error:', err);
        reconnectTimeoutRef.current = setTimeout(connect, 2000);
      }
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) {
        socketRef.current.onopen = null;
        socketRef.current.onmessage = null;
        socketRef.current.onclose = null;
        socketRef.current.onerror = null;
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [url]);

  const sendMessage = useCallback((type: WSClientMessage['type'], payload: any = {}) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type, payload }));
    } else {
      console.warn('[WebSocket] Cannot send message, socket not connected.');
    }
  }, []);

  return {
    isConnected,
    sendMessage
  };
}
