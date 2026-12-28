package com.tasksphere.websocket;

import com.tasksphere.dto.response.ApiResponses.NotificationDto;
import com.tasksphere.dto.response.ApiResponses.RealtimeEvent;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class RealtimePublisher {
    private final SimpMessagingTemplate messagingTemplate;

    public RealtimePublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publishProjectEvent(String type, Long workspaceId, Long projectId, Long taskId, String summary, Object payload) {
        RealtimeEvent event = new RealtimeEvent(type, workspaceId, projectId, taskId, summary, payload, Instant.now());
        if (projectId != null) {
            messagingTemplate.convertAndSend("/topic/projects/" + projectId, event);
        }
        if (workspaceId != null) {
            messagingTemplate.convertAndSend("/topic/workspaces/" + workspaceId, event);
        }
    }

    public void publishNotification(Long recipientUserId, NotificationDto notification) {
        messagingTemplate.convertAndSend("/topic/users/" + recipientUserId + "/notifications", notification);
    }
}
