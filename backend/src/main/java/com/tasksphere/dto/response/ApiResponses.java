package com.tasksphere.dto.response;

import com.tasksphere.entity.enums.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class ApiResponses {
    public record UserDto(
            Long id,
            String fullName,
            String email,
            String avatarUrl,
            String jobTitle,
            UserRole role,
            Instant createdAt
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            UserDto user
    ) {}

    public record WorkspaceDto(
            Long id,
            String name,
            String slug,
            String description,
            String colorHex,
            Long ownerId,
            String ownerName,
            WorkspaceRole myRole,
            long memberCount,
            long projectCount,
            long taskCount,
            Instant createdAt
    ) {}

    public record WorkspaceMemberDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String jobTitle,
            String avatarUrl,
            WorkspaceRole role,
            Instant joinedAt
    ) {}

    public record ProjectDto(
            Long id,
            Long workspaceId,
            String name,
            String projectKey,
            String description,
            ProjectStatus status,
            String colorHex,
            LocalDate dueDate,
            long totalTasks,
            long completedTasks,
            int progressPercent,
            long memberCount,
            String createdByName,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ProjectMemberDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String jobTitle,
            String avatarUrl,
            ProjectRole role,
            Instant addedAt
    ) {}

    public record TaskDto(
            Long id,
            Long projectId,
            Long workspaceId,
            String projectName,
            String projectKey,
            String taskKey,
            String title,
            String description,
            TaskStatus status,
            TaskPriority priority,
            Integer positionIndex,
            LocalDate dueDate,
            Double estimatedHours,
            String labels,
            UserDto assignee,
            UserDto reporter,
            long commentCount,
            long attachmentCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record CommentDto(
            Long id,
            Long taskId,
            UserDto author,
            String content,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record AttachmentDto(
            Long id,
            Long taskId,
            String originalName,
            String contentType,
            Long fileSize,
            UserDto uploadedBy,
            Instant createdAt
    ) {}

    public record NotificationDto(
            Long id,
            Long workspaceId,
            Long taskId,
            String type,
            String title,
            String message,
            boolean read,
            Instant createdAt
    ) {}

    public record ActivityLogDto(
            Long id,
            Long workspaceId,
            Long projectId,
            Long taskId,
            UserDto actor,
            String action,
            String entityType,
            Long entityId,
            String summary,
            Instant createdAt
    ) {}

    public record DashboardSummaryDto(
            long workspaceCount,
            long projectCount,
            long totalTasks,
            long completedTasks,
            long inProgressTasks,
            long overdueTasks,
            int completionRate,
            Map<String, Long> tasksByStatus,
            Map<String, Long> tasksByPriority,
            List<TaskDto> upcomingTasks,
            List<ActivityLogDto> recentActivities
    ) {}

    public record RealtimeEvent(
            String type,
            Long workspaceId,
            Long projectId,
            Long taskId,
            String summary,
            Object payload,
            Instant timestamp
    ) {}
}
