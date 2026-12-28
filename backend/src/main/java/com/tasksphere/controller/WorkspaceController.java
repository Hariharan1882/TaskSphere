package com.tasksphere.controller;

import com.tasksphere.dto.request.DomainRequests.*;
import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.service.ActivityNotificationService;
import com.tasksphere.service.WorkspaceService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces")
@Tag(name = "Workspaces")
public class WorkspaceController {
    private final WorkspaceService workspaceService;
    private final ActivityNotificationService activityService;

    public WorkspaceController(WorkspaceService workspaceService, ActivityNotificationService activityService) {
        this.workspaceService = workspaceService;
        this.activityService = activityService;
    }

    @GetMapping
    public List<WorkspaceDto> list() {
        return workspaceService.listMyWorkspaces();
    }

    @GetMapping("/{id}")
    public WorkspaceDto get(@PathVariable Long id) {
        return workspaceService.getWorkspace(id);
    }

    @PostMapping
    public ResponseEntity<WorkspaceDto> create(@Valid @RequestBody WorkspaceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workspaceService.createWorkspace(request));
    }

    @PutMapping("/{id}")
    public WorkspaceDto update(@PathVariable Long id, @Valid @RequestBody WorkspaceRequest request) {
        return workspaceService.updateWorkspace(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        workspaceService.deleteWorkspace(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/members")
    public List<WorkspaceMemberDto> listMembers(@PathVariable Long id) {
        return workspaceService.listMembers(id);
    }

    @PostMapping("/{id}/members/invite")
    public ResponseEntity<WorkspaceMemberDto> inviteMember(
            @PathVariable Long id, @Valid @RequestBody InviteMemberRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workspaceService.inviteMember(id, request));
    }

    @PatchMapping("/{id}/members/{memberId}/role")
    public WorkspaceMemberDto updateMemberRole(
            @PathVariable Long id, @PathVariable Long memberId, @Valid @RequestBody UpdateMemberRoleRequest request) {
        return workspaceService.updateMemberRole(id, memberId, request);
    }

    @DeleteMapping("/{id}/members/{memberId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long id, @PathVariable Long memberId) {
        workspaceService.removeMember(id, memberId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/activity")
    public List<ActivityLogDto> activity(@PathVariable Long id) {
        return activityService.workspaceActivity(id);
    }
}
