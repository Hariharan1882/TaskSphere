package com.tasksphere.service;

import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.entity.TaskItem;
import com.tasksphere.entity.User;
import com.tasksphere.entity.enums.TaskPriority;
import com.tasksphere.entity.enums.TaskStatus;
import com.tasksphere.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class DashboardService {
    private final WorkspaceRepository workspaceRepository;
    private final ProjectRepository projectRepository;
    private final TaskItemRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final TaskAttachmentRepository attachmentRepository;
    private final ActivityLogRepository activityLogRepository;
    private final CurrentUserService currentUserService;
    private final DtoMapper mapper;

    public DashboardService(
            WorkspaceRepository workspaceRepository,
            ProjectRepository projectRepository,
            TaskItemRepository taskRepository,
            TaskCommentRepository commentRepository,
            TaskAttachmentRepository attachmentRepository,
            ActivityLogRepository activityLogRepository,
            CurrentUserService currentUserService,
            DtoMapper mapper) {
        this.workspaceRepository = workspaceRepository;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.activityLogRepository = activityLogRepository;
        this.currentUserService = currentUserService;
        this.mapper = mapper;
    }

    public DashboardSummaryDto getSummary(Long workspaceId) {
        User me = currentUserService.getCurrentUser();
        List<Long> wsIds;
        if (workspaceId != null) {
            currentUserService.requireWorkspaceMember(workspaceId, me.getId());
            wsIds = List.of(workspaceId);
        } else {
            wsIds = workspaceRepository.findAllByMemberUserId(me.getId())
                    .stream().map(w -> w.getId()).toList();
        }

        long projectCount = 0;
        List<TaskItem> allTasks = new ArrayList<>();
        List<ActivityLogDto> activities = new ArrayList<>();

        for (Long id : wsIds) {
            projectCount += projectRepository.countByWorkspaceId(id);
            allTasks.addAll(taskRepository.findByProjectWorkspaceIdOrderByUpdatedAtDesc(id));
            activities.addAll(activityLogRepository.findTop50ByWorkspaceIdOrderByCreatedAtDesc(id)
                    .stream().limit(12).map(mapper::toActivityLogDto).toList());
        }

        activities.sort(Comparator.comparing(ActivityLogDto::createdAt).reversed());
        if (activities.size() > 15) activities = activities.subList(0, 15);

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (TaskStatus s : TaskStatus.values()) byStatus.put(s.name(), 0L);

        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (TaskPriority p : TaskPriority.values()) byPriority.put(p.name(), 0L);

        long completed = 0;
        long inProgress = 0;
        long overdue = 0;
        LocalDate today = LocalDate.now();

        for (TaskItem t : allTasks) {
            byStatus.merge(t.getStatus().name(), 1L, Long::sum);
            byPriority.merge(t.getPriority().name(), 1L, Long::sum);
            if (t.getStatus() == TaskStatus.DONE) completed++;
            if (t.getStatus() == TaskStatus.IN_PROGRESS) inProgress++;
            if (t.getStatus() != TaskStatus.DONE && t.getDueDate() != null && t.getDueDate().isBefore(today)) {
                overdue++;
            }
        }

        int rate = allTasks.isEmpty() ? 0 : (int) Math.round((completed * 100.0) / allTasks.size());

        List<TaskDto> upcoming = allTasks.stream()
                .filter(t -> t.getStatus() != TaskStatus.DONE)
                .sorted(Comparator.comparing(TaskItem::getDueDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(6)
                .map(t -> mapper.toTaskDto(t,
                        commentRepository.countByTaskId(t.getId()),
                        attachmentRepository.countByTaskId(t.getId())))
                .toList();

        return new DashboardSummaryDto(
                wsIds.size(), projectCount, allTasks.size(),
                completed, inProgress, overdue, rate,
                byStatus, byPriority, upcoming, activities
        );
    }
}
