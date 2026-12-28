package com.tasksphere.controller;

import com.tasksphere.dto.request.DomainRequests.*;
import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.entity.TaskAttachment;
import com.tasksphere.entity.enums.TaskPriority;
import com.tasksphere.entity.enums.TaskStatus;
import com.tasksphere.service.FileStorageService;
import com.tasksphere.service.TaskService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
@Tag(name = "Tasks, Comments & Attachments")
public class TaskController {
    private final TaskService taskService;
    private final FileStorageService fileStorageService;

    public TaskController(TaskService taskService, FileStorageService fileStorageService) {
        this.taskService = taskService;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping("/workspaces/{workspaceId}/tasks")
    public List<TaskDto> listWorkspaceTasks(@PathVariable Long workspaceId) {
        return taskService.listWorkspaceTasks(workspaceId);
    }

    @GetMapping("/projects/{projectId}/tasks")
    public List<TaskDto> listTasks(
            @PathVariable Long projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) String search) {
        return taskService.listTasks(projectId, status, priority, assigneeId, search);
    }

    @PostMapping("/projects/{projectId}/tasks")
    public ResponseEntity<TaskDto> createTask(
            @PathVariable Long projectId, @Valid @RequestBody TaskCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(projectId, request));
    }

    @GetMapping("/tasks/{taskId}")
    public TaskDto getTask(@PathVariable Long taskId) {
        return taskService.getTask(taskId);
    }

    @PutMapping("/tasks/{taskId}")
    public TaskDto updateTask(@PathVariable Long taskId, @Valid @RequestBody TaskUpdateRequest request) {
        return taskService.updateTask(taskId, request);
    }

    @PatchMapping("/tasks/{taskId}/move")
    public TaskDto moveTask(@PathVariable Long taskId, @Valid @RequestBody TaskMoveRequest request) {
        return taskService.moveTask(taskId, request);
    }

    @DeleteMapping("/tasks/{taskId}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(taskId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/tasks/{taskId}/comments")
    public List<CommentDto> listComments(@PathVariable Long taskId) {
        return taskService.listComments(taskId);
    }

    @PostMapping("/tasks/{taskId}/comments")
    public ResponseEntity<CommentDto> addComment(
            @PathVariable Long taskId, @Valid @RequestBody CommentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.addComment(taskId, request));
    }

    @DeleteMapping("/tasks/{taskId}/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long taskId, @PathVariable Long commentId) {
        taskService.deleteComment(taskId, commentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/tasks/{taskId}/attachments")
    public List<AttachmentDto> listAttachments(@PathVariable Long taskId) {
        return taskService.listAttachments(taskId);
    }

    @PostMapping(value = "/tasks/{taskId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AttachmentDto> uploadAttachment(
            @PathVariable Long taskId, @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.uploadAttachment(taskId, file));
    }

    @GetMapping("/attachments/{attachmentId}/download")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long attachmentId) {
        TaskAttachment att = taskService.getAuthorizedAttachment(attachmentId);
        Resource resource = fileStorageService.loadAsResource(att.getStoredName());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(att.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + att.getOriginalName() + "\"")
                .body(resource);
    }

    @DeleteMapping("/attachments/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Long attachmentId) {
        taskService.deleteAttachment(attachmentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/tasks/{taskId}/activity")
    public List<ActivityLogDto> activity(@PathVariable Long taskId) {
        return taskService.getTaskActivity(taskId);
    }
}
