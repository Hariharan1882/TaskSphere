package com.tasksphere.controller;

import com.tasksphere.dto.request.DomainRequests.*;
import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.service.ProjectService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@Tag(name = "Projects")
public class ProjectController {
    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping("/workspaces/{workspaceId}/projects")
    public List<ProjectDto> listByWorkspace(@PathVariable Long workspaceId) {
        return projectService.listByWorkspace(workspaceId);
    }

    @PostMapping("/workspaces/{workspaceId}/projects")
    public ResponseEntity<ProjectDto> create(
            @PathVariable Long workspaceId, @Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.createProject(workspaceId, request));
    }

    @GetMapping("/projects/{projectId}")
    public ProjectDto get(@PathVariable Long projectId) {
        return projectService.getProject(projectId);
    }

    @PutMapping("/projects/{projectId}")
    public ProjectDto update(@PathVariable Long projectId, @Valid @RequestBody ProjectRequest request) {
        return projectService.updateProject(projectId, request);
    }

    @DeleteMapping("/projects/{projectId}")
    public ResponseEntity<Void> delete(@PathVariable Long projectId) {
        projectService.deleteProject(projectId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/projects/{projectId}/members")
    public List<ProjectMemberDto> listMembers(@PathVariable Long projectId) {
        return projectService.listMembers(projectId);
    }

    @PostMapping("/projects/{projectId}/members")
    public ResponseEntity<ProjectMemberDto> addMember(
            @PathVariable Long projectId, @Valid @RequestBody AddProjectMemberRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.addMember(projectId, request));
    }

    @DeleteMapping("/projects/{projectId}/members/{memberId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long projectId, @PathVariable Long memberId) {
        projectService.removeMember(projectId, memberId);
        return ResponseEntity.noContent().build();
    }
}
