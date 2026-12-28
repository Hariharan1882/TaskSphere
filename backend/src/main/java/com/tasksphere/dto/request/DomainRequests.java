package com.tasksphere.dto.request;

import com.tasksphere.entity.enums.ProjectRole;
import com.tasksphere.entity.enums.ProjectStatus;
import com.tasksphere.entity.enums.TaskPriority;
import com.tasksphere.entity.enums.TaskStatus;
import com.tasksphere.entity.enums.WorkspaceRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public class DomainRequests {
    public record WorkspaceRequest(
            @NotBlank(message = "Workspace name is required")
            @Size(min = 2, max = 120)
            String name,
            @Size(max = 1000)
            String description,
            @Size(max = 16)
            String colorHex
    ) {}

    public record InviteMemberRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email")
            String email,
            WorkspaceRole role
    ) {}

    public record UpdateMemberRoleRequest(
            @NotNull WorkspaceRole role
    ) {}

    public record ProjectRequest(
            @NotBlank(message = "Project name is required")
            @Size(min = 2, max = 140)
            String name,
            @NotBlank(message = "Project key is required")
            @Size(min = 2, max = 12)
            String projectKey,
            @Size(max = 2000)
            String description,
            ProjectStatus status,
            @Size(max = 16)
            String colorHex,
            LocalDate dueDate
    ) {}

    public record AddProjectMemberRequest(
            @NotNull Long userId,
            ProjectRole role
    ) {}

    public record TaskCreateRequest(
            @NotBlank(message = "Task title is required")
            @Size(min = 2, max = 240)
            String title,
            @Size(max = 5000)
            String description,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            Double estimatedHours,
            @Size(max = 255)
            String labels,
            Long assigneeId
    ) {}

    public record TaskUpdateRequest(
            @Size(min = 2, max = 240)
            String title,
            @Size(max = 5000)
            String description,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            Double estimatedHours,
            @Size(max = 255)
            String labels,
            Long assigneeId,
            boolean clearAssignee,
            boolean clearDueDate
    ) {}

    public record TaskMoveRequest(
            @NotNull TaskStatus status,
            @NotNull Integer positionIndex
    ) {}

    public record CommentRequest(
            @NotBlank(message = "Comment cannot be empty")
            @Size(max = 4000)
            String content
    ) {}
}
