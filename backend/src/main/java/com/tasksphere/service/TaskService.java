package com.tasksphere.service;

import com.tasksphere.dto.request.DomainRequests.*;
import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.entity.*;
import com.tasksphere.entity.enums.*;
import com.tasksphere.exception.BadRequestException;
import com.tasksphere.exception.ForbiddenException;
import com.tasksphere.exception.ResourceNotFoundException;
import com.tasksphere.repository.*;
import com.tasksphere.websocket.RealtimePublisher;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class TaskService {
    private final TaskItemRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final TaskCommentRepository commentRepository;
    private final TaskAttachmentRepository attachmentRepository;
    private final FileStorageService fileStorageService;
    private final CurrentUserService currentUserService;
    private final ActivityNotificationService activityService;
    private final RealtimePublisher realtimePublisher;
    private final DtoMapper mapper;

    public TaskService(
            TaskItemRepository taskRepository,
            ProjectRepository projectRepository,
            UserRepository userRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            TaskCommentRepository commentRepository,
            TaskAttachmentRepository attachmentRepository,
            FileStorageService fileStorageService,
            CurrentUserService currentUserService,
            ActivityNotificationService activityService,
            RealtimePublisher realtimePublisher,
            DtoMapper mapper) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.fileStorageService = fileStorageService;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
        this.realtimePublisher = realtimePublisher;
        this.mapper = mapper;
    }

    public List<TaskDto> listTasks(Long projectId, TaskStatus status, TaskPriority priority, Long assigneeId, String search) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceMember(p.getWorkspace().getId(), me.getId());

        Specification<TaskItem> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("project").get("id"), projectId));
            if (status != null) predicates.add(cb.equal(root.get("status"), status));
            if (priority != null) predicates.add(cb.equal(root.get("priority"), priority));
            if (assigneeId != null) predicates.add(cb.equal(root.get("assignee").get("id"), assigneeId));
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("taskKey")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("labels"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return taskRepository.findAll(spec, Sort.by(Sort.Order.asc("positionIndex"), Sort.Order.asc("createdAt")))
                .stream().map(this::toDto).toList();
    }

    public List<TaskDto> listWorkspaceTasks(Long workspaceId) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceMember(workspaceId, me.getId());
        return taskRepository.findByProjectWorkspaceIdOrderByUpdatedAtDesc(workspaceId)
                .stream().map(this::toDto).toList();
    }

    public TaskDto getTask(Long taskId) {
        User me = currentUserService.getCurrentUser();
        TaskItem t = findTask(taskId);
        currentUserService.requireWorkspaceMember(t.getProject().getWorkspace().getId(), me.getId());
        return toDto(t);
    }

    @Transactional
    public TaskDto createTask(Long projectId, TaskCreateRequest req) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        Long wsId = p.getWorkspace().getId();
        currentUserService.requireWorkspaceWrite(wsId, me.getId());

        int nextSeq = (p.getTaskSeq() == null ? 0 : p.getTaskSeq()) + 1;
        p.setTaskSeq(nextSeq);
        projectRepository.save(p);

        TaskStatus status = req.status() != null ? req.status() : TaskStatus.TODO;
        int nextPos = (int) taskRepository.countByProjectIdAndStatus(projectId, status);

        TaskItem task = new TaskItem();
        task.setProject(p);
        task.setTaskKey(p.getProjectKey() + "-" + nextSeq);
        task.setTitle(req.title().trim());
        task.setDescription(req.description() != null ? req.description().trim() : null);
        task.setStatus(status);
        task.setPriority(req.priority() != null ? req.priority() : TaskPriority.MEDIUM);
        task.setPositionIndex(nextPos);
        task.setDueDate(req.dueDate());
        task.setEstimatedHours(req.estimatedHours());
        task.setLabels(req.labels() != null ? req.labels().trim() : null);
        task.setReporter(me);

        if (req.assigneeId() != null) {
            User assignee = validateAssignee(wsId, req.assigneeId());
            task.setAssignee(assignee);
        }

        task = taskRepository.save(task);
        String summary = me.getFullName() + " created " + task.getTaskKey() + ": " + task.getTitle();
        activityService.log(p.getWorkspace(), p, task, me, "TASK_CREATED", "TASK", task.getId(), summary);

        if (task.getAssignee() != null && !task.getAssignee().getId().equals(me.getId())) {
            activityService.notifyUser(task.getAssignee(), p.getWorkspace(), task, "TASK_ASSIGNED",
                    "New task assigned", me.getFullName() + " assigned you " + task.getTaskKey() + ": " + task.getTitle());
        }

        TaskDto dto = toDto(task);
        realtimePublisher.publishProjectEvent("TASK_CREATED", wsId, projectId, task.getId(), summary, dto);
        return dto;
    }

    @Transactional
    public TaskDto updateTask(Long taskId, TaskUpdateRequest req) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        Project p = task.getProject();
        Long wsId = p.getWorkspace().getId();
        currentUserService.requireWorkspaceWrite(wsId, me.getId());

        User previousAssignee = task.getAssignee();
        TaskStatus previousStatus = task.getStatus();

        if (req.title() != null && !req.title().isBlank()) task.setTitle(req.title().trim());
        if (req.description() != null) task.setDescription(req.description().trim());
        if (req.status() != null) task.setStatus(req.status());
        if (req.priority() != null) task.setPriority(req.priority());
        if (req.clearDueDate()) task.setDueDate(null);
        else if (req.dueDate() != null) task.setDueDate(req.dueDate());
        if (req.estimatedHours() != null) task.setEstimatedHours(req.estimatedHours());
        if (req.labels() != null) task.setLabels(req.labels().trim());

        if (req.clearAssignee()) {
            task.setAssignee(null);
        } else if (req.assigneeId() != null) {
            task.setAssignee(validateAssignee(wsId, req.assigneeId()));
        }

        task = taskRepository.save(task);

        String summary = previousStatus != task.getStatus()
                ? me.getFullName() + " moved " + task.getTaskKey() + " from " + previousStatus + " to " + task.getStatus()
                : me.getFullName() + " updated " + task.getTaskKey();
        activityService.log(p.getWorkspace(), p, task, me, "TASK_UPDATED", "TASK", task.getId(), summary);

        if (task.getAssignee() != null
                && !task.getAssignee().getId().equals(me.getId())
                && (previousAssignee == null || !previousAssignee.getId().equals(task.getAssignee().getId()))) {
            activityService.notifyUser(task.getAssignee(), p.getWorkspace(), task, "TASK_ASSIGNED",
                    "Task assigned to you", me.getFullName() + " assigned you " + task.getTaskKey() + ": " + task.getTitle());
        }

        TaskDto dto = toDto(task);
        realtimePublisher.publishProjectEvent("TASK_UPDATED", wsId, p.getId(), task.getId(), summary, dto);
        return dto;
    }

    @Transactional
    public TaskDto moveTask(Long taskId, TaskMoveRequest req) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        Project p = task.getProject();
        Long wsId = p.getWorkspace().getId();
        currentUserService.requireWorkspaceWrite(wsId, me.getId());

        TaskStatus oldStatus = task.getStatus();
        TaskStatus newStatus = req.status();
        int targetIndex = Math.max(0, req.positionIndex());

        // Remove from old column list and re-index
        List<TaskItem> destList = new ArrayList<>(
                taskRepository.findByProjectIdAndStatusOrderByPositionIndexAscCreatedAtAsc(p.getId(), newStatus));
        destList.removeIf(t -> t.getId().equals(task.getId()));
        if (targetIndex > destList.size()) targetIndex = destList.size();

        task.setStatus(newStatus);
        destList.add(targetIndex, task);
        for (int i = 0; i < destList.size(); i++) {
            destList.get(i).setPositionIndex(i);
        }
        taskRepository.saveAll(destList);

        if (oldStatus != newStatus) {
            List<TaskItem> oldList = new ArrayList<>(
                    taskRepository.findByProjectIdAndStatusOrderByPositionIndexAscCreatedAtAsc(p.getId(), oldStatus));
            oldList.removeIf(t -> t.getId().equals(task.getId()));
            for (int i = 0; i < oldList.size(); i++) {
                oldList.get(i).setPositionIndex(i);
            }
            taskRepository.saveAll(oldList);
        }

        String summary = oldStatus != newStatus
                ? me.getFullName() + " moved " + task.getTaskKey() + " to " + newStatus
                : me.getFullName() + " reordered " + task.getTaskKey();
        activityService.log(p.getWorkspace(), p, task, me, "TASK_MOVED", "TASK", task.getId(), summary);

        if (oldStatus != newStatus && task.getReporter() != null && !task.getReporter().getId().equals(me.getId())) {
            activityService.notifyUser(task.getReporter(), p.getWorkspace(), task, "TASK_STATUS_CHANGED",
                    task.getTaskKey() + " moved to " + newStatus, summary);
        }

        TaskDto dto = toDto(task);
        realtimePublisher.publishProjectEvent("TASK_MOVED", wsId, p.getId(), task.getId(), summary, dto);
        return dto;
    }

    @Transactional
    public void deleteTask(Long taskId) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        Project p = task.getProject();
        Long wsId = p.getWorkspace().getId();
        currentUserService.requireWorkspaceWrite(wsId, me.getId());

        String key = task.getTaskKey();
        // Clean up stored attachment files
        attachmentRepository.findByTaskIdOrderByCreatedAtDesc(taskId)
                .forEach(a -> fileStorageService.deleteIfExists(a.getStoredName()));
        taskRepository.delete(task);

        String summary = me.getFullName() + " deleted " + key;
        activityService.log(p.getWorkspace(), p, null, me, "TASK_DELETED", "TASK", taskId, summary);
        realtimePublisher.publishProjectEvent("TASK_DELETED", wsId, p.getId(), taskId, summary, taskId);
    }

    // Comments
    public List<CommentDto> listComments(Long taskId) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        currentUserService.requireWorkspaceMember(task.getProject().getWorkspace().getId(), me.getId());
        return commentRepository.findByTaskIdOrderByCreatedAtAsc(taskId)
                .stream().map(mapper::toCommentDto).toList();
    }

    @Transactional
    public CommentDto addComment(Long taskId, CommentRequest req) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        Project p = task.getProject();
        Long wsId = p.getWorkspace().getId();
        currentUserService.requireWorkspaceWrite(wsId, me.getId());

        TaskComment c = new TaskComment();
        c.setTask(task);
        c.setAuthor(me);
        c.setContent(req.content().trim());
        c = commentRepository.save(c);

        String summary = me.getFullName() + " commented on " + task.getTaskKey();
        activityService.log(p.getWorkspace(), p, task, me, "COMMENT_ADDED", "TASK_COMMENT", c.getId(), summary);
        if (task.getAssignee() != null && !task.getAssignee().getId().equals(me.getId())) {
            activityService.notifyUser(task.getAssignee(), p.getWorkspace(), task, "COMMENT_ADDED",
                    "New comment on " + task.getTaskKey(), me.getFullName() + ": " + truncate(c.getContent(), 100));
        }

        CommentDto dto = mapper.toCommentDto(c);
        realtimePublisher.publishProjectEvent("COMMENT_ADDED", wsId, p.getId(), task.getId(), summary, dto);
        return dto;
    }

    @Transactional
    public void deleteComment(Long taskId, Long commentId) {
        User me = currentUserService.getCurrentUser();
        TaskComment c = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found."));
        if (!c.getTask().getId().equals(taskId)) {
            throw new BadRequestException("Comment does not belong to this task.");
        }
        if (!c.getAuthor().getId().equals(me.getId())) {
            currentUserService.requireWorkspaceAdmin(c.getTask().getProject().getWorkspace().getId(), me.getId());
        }
        commentRepository.delete(c);
    }

    // Attachments
    public List<AttachmentDto> listAttachments(Long taskId) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        currentUserService.requireWorkspaceMember(task.getProject().getWorkspace().getId(), me.getId());
        return attachmentRepository.findByTaskIdOrderByCreatedAtDesc(taskId)
                .stream().map(mapper::toAttachmentDto).toList();
    }

    @Transactional
    public AttachmentDto uploadAttachment(Long taskId, MultipartFile file) {
        User me = currentUserService.getCurrentUser();
        TaskItem task = findTask(taskId);
        Project p = task.getProject();
        Long wsId = p.getWorkspace().getId();
        currentUserService.requireWorkspaceWrite(wsId, me.getId());

        FileStorageService.StoredFile stored = fileStorageService.store(file);
        TaskAttachment att = new TaskAttachment();
        att.setTask(task);
        att.setUploadedBy(me);
        att.setOriginalName(stored.originalName());
        att.setStoredName(stored.storedName());
        att.setContentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
        att.setFileSize(file.getSize());
        att.setStoragePath(stored.storagePath());
        att = attachmentRepository.save(att);

        String summary = me.getFullName() + " attached \"" + att.getOriginalName() + "\" to " + task.getTaskKey();
        activityService.log(p.getWorkspace(), p, task, me, "ATTACHMENT_ADDED", "TASK_ATTACHMENT", att.getId(), summary);
        AttachmentDto dto = mapper.toAttachmentDto(att);
        realtimePublisher.publishProjectEvent("ATTACHMENT_ADDED", wsId, p.getId(), task.getId(), summary, dto);
        return dto;
    }

    public TaskAttachment getAuthorizedAttachment(Long attachmentId) {
        User me = currentUserService.getCurrentUser();
        TaskAttachment att = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
        currentUserService.requireWorkspaceMember(att.getTask().getProject().getWorkspace().getId(), me.getId());
        return att;
    }

    @Transactional
    public void deleteAttachment(Long attachmentId) {
        User me = currentUserService.getCurrentUser();
        TaskAttachment att = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
        currentUserService.requireWorkspaceWrite(att.getTask().getProject().getWorkspace().getId(), me.getId());
        if (!att.getUploadedBy().getId().equals(me.getId())) {
            currentUserService.requireWorkspaceAdmin(att.getTask().getProject().getWorkspace().getId(), me.getId());
        }
        fileStorageService.deleteIfExists(att.getStoredName());
        attachmentRepository.delete(att);
    }

    public List<ActivityLogDto> getTaskActivity(Long taskId) {
        TaskItem task = findTask(taskId);
        return activityService.taskActivity(taskId, task.getProject().getWorkspace().getId());
    }

    private TaskItem findTask(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
    }

    private User validateAssignee(Long workspaceId, Long assigneeId) {
        if (!workspaceMemberRepository.existsByWorkspaceIdAndUserId(workspaceId, assigneeId)) {
            throw new BadRequestException("Assignee must be a member of the workspace.");
        }
        return userRepository.findById(assigneeId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignee user not found."));
    }

    private TaskDto toDto(TaskItem t) {
        return mapper.toTaskDto(t,
                commentRepository.countByTaskId(t.getId()),
                attachmentRepository.countByTaskId(t.getId()));
    }

    private String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }
}
