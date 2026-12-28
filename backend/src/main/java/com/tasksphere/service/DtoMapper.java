package com.tasksphere.service;

import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.entity.*;
import com.tasksphere.entity.enums.WorkspaceRole;
import org.springframework.stereotype.Component;

@Component
public class DtoMapper {
    public UserDto toUserDto(User u) {
        if (u == null) return null;
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getAvatarUrl(), u.getJobTitle(), u.getRole(), u.getCreatedAt());
    }

    public WorkspaceDto toWorkspaceDto(Workspace w, WorkspaceRole myRole, long memberCount, long projectCount, long taskCount) {
        return new WorkspaceDto(
                w.getId(), w.getName(), w.getSlug(), w.getDescription(), w.getColorHex(),
                w.getOwner().getId(), w.getOwner().getFullName(), myRole,
                memberCount, projectCount, taskCount, w.getCreatedAt()
        );
    }

    public WorkspaceMemberDto toWorkspaceMemberDto(WorkspaceMember wm) {
        User u = wm.getUser();
        return new WorkspaceMemberDto(
                wm.getId(), u.getId(), u.getFullName(), u.getEmail(),
                u.getJobTitle(), u.getAvatarUrl(), wm.getMemberRole(), wm.getJoinedAt()
        );
    }

    public ProjectDto toProjectDto(Project p, long totalTasks, long completedTasks, long memberCount) {
        int progress = totalTasks == 0 ? 0 : (int) Math.round((completedTasks * 100.0) / totalTasks);
        return new ProjectDto(
                p.getId(), p.getWorkspace().getId(), p.getName(), p.getProjectKey(),
                p.getDescription(), p.getStatus(), p.getColorHex(), p.getDueDate(),
                totalTasks, completedTasks, progress, memberCount,
                p.getCreatedBy().getFullName(), p.getCreatedAt(), p.getUpdatedAt()
        );
    }

    public ProjectMemberDto toProjectMemberDto(ProjectMember pm) {
        User u = pm.getUser();
        return new ProjectMemberDto(
                pm.getId(), u.getId(), u.getFullName(), u.getEmail(),
                u.getJobTitle(), u.getAvatarUrl(), pm.getProjectRole(), pm.getAddedAt()
        );
    }

    public TaskDto toTaskDto(TaskItem t, long commentCount, long attachmentCount) {
        return new TaskDto(
                t.getId(),
                t.getProject().getId(),
                t.getProject().getWorkspace().getId(),
                t.getProject().getName(),
                t.getProject().getProjectKey(),
                t.getTaskKey(),
                t.getTitle(),
                t.getDescription(),
                t.getStatus(),
                t.getPriority(),
                t.getPositionIndex(),
                t.getDueDate(),
                t.getEstimatedHours(),
                t.getLabels(),
                toUserDto(t.getAssignee()),
                toUserDto(t.getReporter()),
                commentCount,
                attachmentCount,
                t.getCreatedAt(),
                t.getUpdatedAt()
        );
    }

    public CommentDto toCommentDto(TaskComment c) {
        return new CommentDto(c.getId(), c.getTask().getId(), toUserDto(c.getAuthor()), c.getContent(), c.getCreatedAt(), c.getUpdatedAt());
    }

    public AttachmentDto toAttachmentDto(TaskAttachment a) {
        return new AttachmentDto(a.getId(), a.getTask().getId(), a.getOriginalName(), a.getContentType(), a.getFileSize(), toUserDto(a.getUploadedBy()), a.getCreatedAt());
    }

    public NotificationDto toNotificationDto(Notification n) {
        return new NotificationDto(
                n.getId(),
                n.getWorkspace() != null ? n.getWorkspace().getId() : null,
                n.getTask() != null ? n.getTask().getId() : null,
                n.getType(), n.getTitle(), n.getMessage(), n.isRead(), n.getCreatedAt()
        );
    }

    public ActivityLogDto toActivityLogDto(ActivityLog a) {
        return new ActivityLogDto(
                a.getId(),
                a.getWorkspace().getId(),
                a.getProject() != null ? a.getProject().getId() : null,
                a.getTask() != null ? a.getTask().getId() : null,
                toUserDto(a.getActor()),
                a.getAction(), a.getEntityType(), a.getEntityId(), a.getSummary(), a.getCreatedAt()
        );
    }
}
