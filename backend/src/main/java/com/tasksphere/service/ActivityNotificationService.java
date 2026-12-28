package com.tasksphere.service;

import com.tasksphere.dto.response.ApiResponses.ActivityLogDto;
import com.tasksphere.dto.response.ApiResponses.NotificationDto;
import com.tasksphere.entity.*;
import com.tasksphere.exception.ForbiddenException;
import com.tasksphere.exception.ResourceNotFoundException;
import com.tasksphere.repository.ActivityLogRepository;
import com.tasksphere.repository.NotificationRepository;
import com.tasksphere.websocket.RealtimePublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class ActivityNotificationService {
    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;
    private final DtoMapper mapper;
    private final RealtimePublisher realtimePublisher;
    private final CurrentUserService currentUserService;

    public ActivityNotificationService(
            ActivityLogRepository activityLogRepository,
            NotificationRepository notificationRepository,
            DtoMapper mapper,
            RealtimePublisher realtimePublisher,
            CurrentUserService currentUserService) {
        this.activityLogRepository = activityLogRepository;
        this.notificationRepository = notificationRepository;
        this.mapper = mapper;
        this.realtimePublisher = realtimePublisher;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public ActivityLog log(Workspace workspace, Project project, TaskItem task, User actor,
                           String action, String entityType, Long entityId, String summary) {
        ActivityLog log = new ActivityLog();
        log.setWorkspace(workspace);
        log.setProject(project);
        log.setTask(task);
        log.setActor(actor);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setSummary(summary);
        return activityLogRepository.save(log);
    }

    @Transactional
    public void notifyUser(User recipient, Workspace workspace, TaskItem task, String type, String title, String message) {
        if (recipient == null) return;
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setWorkspace(workspace);
        n.setTask(task);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n = notificationRepository.save(n);
        realtimePublisher.publishNotification(recipient.getId(), mapper.toNotificationDto(n));
    }

    public List<NotificationDto> myNotifications() {
        User me = currentUserService.getCurrentUser();
        return notificationRepository.findTop50ByRecipientIdOrderByCreatedAtDesc(me.getId())
                .stream().map(mapper::toNotificationDto).toList();
    }

    public long myUnreadCount() {
        User me = currentUserService.getCurrentUser();
        return notificationRepository.countByRecipientIdAndReadFalse(me.getId());
    }

    @Transactional
    public NotificationDto markRead(Long notificationId) {
        User me = currentUserService.getCurrentUser();
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!n.getRecipient().getId().equals(me.getId())) {
            throw new ForbiddenException("Cannot modify another user's notification.");
        }
        n.setRead(true);
        return mapper.toNotificationDto(notificationRepository.save(n));
    }

    @Transactional
    public void markAllRead() {
        User me = currentUserService.getCurrentUser();
        notificationRepository.markAllReadByRecipientId(me.getId());
    }

    public List<ActivityLogDto> workspaceActivity(Long workspaceId) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceMember(workspaceId, me.getId());
        return activityLogRepository.findTop50ByWorkspaceIdOrderByCreatedAtDesc(workspaceId)
                .stream().map(mapper::toActivityLogDto).toList();
    }

    public List<ActivityLogDto> taskActivity(Long taskId, Long workspaceId) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceMember(workspaceId, me.getId());
        return activityLogRepository.findTop50ByTaskIdOrderByCreatedAtDesc(taskId)
                .stream().map(mapper::toActivityLogDto).toList();
    }
}
