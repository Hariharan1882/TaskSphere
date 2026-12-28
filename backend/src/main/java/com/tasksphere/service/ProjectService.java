package com.tasksphere.service;

import com.tasksphere.dto.request.DomainRequests.*;
import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.entity.*;
import com.tasksphere.entity.enums.*;
import com.tasksphere.exception.BadRequestException;
import com.tasksphere.exception.ResourceNotFoundException;
import com.tasksphere.repository.*;
import com.tasksphere.websocket.RealtimePublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class ProjectService {
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final TaskItemRepository taskRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final ActivityNotificationService activityService;
    private final RealtimePublisher realtimePublisher;
    private final DtoMapper mapper;

    public ProjectService(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            WorkspaceRepository workspaceRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            TaskItemRepository taskRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService,
            ActivityNotificationService activityService,
            RealtimePublisher realtimePublisher,
            DtoMapper mapper) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.workspaceRepository = workspaceRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
        this.realtimePublisher = realtimePublisher;
        this.mapper = mapper;
    }

    public List<ProjectDto> listByWorkspace(Long workspaceId) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceMember(workspaceId, me.getId());
        return projectRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId).stream()
                .map(this::toDto).toList();
    }

    public ProjectDto getProject(Long projectId) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceMember(p.getWorkspace().getId(), me.getId());
        return toDto(p);
    }

    @Transactional
    public ProjectDto createProject(Long workspaceId, ProjectRequest req) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceWrite(workspaceId, me.getId());
        Workspace w = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));

        String key = req.projectKey().trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
        if (key.length() < 2 || key.length() > 12) {
            throw new BadRequestException("Project key must be 2–12 alphanumeric characters.");
        }
        if (projectRepository.existsByWorkspaceIdAndProjectKeyIgnoreCase(workspaceId, key)) {
            throw new BadRequestException("Project key \"" + key + "\" already exists in this workspace.");
        }

        Project p = new Project();
        p.setWorkspace(w);
        p.setName(req.name().trim());
        p.setProjectKey(key);
        p.setDescription(req.description() != null ? req.description().trim() : null);
        p.setStatus(req.status() != null ? req.status() : ProjectStatus.ACTIVE);
        p.setColorHex(req.colorHex() != null && !req.colorHex().isBlank() ? req.colorHex().trim() : "#0D9488");
        p.setDueDate(req.dueDate());
        p.setCreatedBy(me);
        p = projectRepository.save(p);

        ProjectMember lead = new ProjectMember();
        lead.setProject(p);
        lead.setUser(me);
        lead.setProjectRole(ProjectRole.LEAD);
        projectMemberRepository.save(lead);

        String summary = me.getFullName() + " created project \"" + p.getName() + "\" (" + p.getProjectKey() + ")";
        activityService.log(w, p, null, me, "PROJECT_CREATED", "PROJECT", p.getId(), summary);
        ProjectDto dto = toDto(p);
        realtimePublisher.publishProjectEvent("PROJECT_CREATED", workspaceId, p.getId(), null, summary, dto);
        return dto;
    }

    @Transactional
    public ProjectDto updateProject(Long projectId, ProjectRequest req) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceWrite(p.getWorkspace().getId(), me.getId());

        p.setName(req.name().trim());
        p.setDescription(req.description() != null ? req.description().trim() : null);
        if (req.status() != null) p.setStatus(req.status());
        if (req.colorHex() != null && !req.colorHex().isBlank()) p.setColorHex(req.colorHex().trim());
        p.setDueDate(req.dueDate());
        p = projectRepository.save(p);

        String summary = me.getFullName() + " updated project \"" + p.getName() + "\"";
        activityService.log(p.getWorkspace(), p, null, me, "PROJECT_UPDATED", "PROJECT", p.getId(), summary);
        ProjectDto dto = toDto(p);
        realtimePublisher.publishProjectEvent("PROJECT_UPDATED", p.getWorkspace().getId(), p.getId(), null, summary, dto);
        return dto;
    }

    @Transactional
    public void deleteProject(Long projectId) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceAdmin(p.getWorkspace().getId(), me.getId());
        Long wsId = p.getWorkspace().getId();
        String name = p.getName();
        projectRepository.delete(p);
        activityService.log(p.getWorkspace(), null, null, me, "PROJECT_DELETED", "PROJECT", projectId,
                me.getFullName() + " deleted project \"" + name + "\"");
        realtimePublisher.publishProjectEvent("PROJECT_DELETED", wsId, projectId, null, name + " deleted", null);
    }

    public List<ProjectMemberDto> listMembers(Long projectId) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceMember(p.getWorkspace().getId(), me.getId());
        return projectMemberRepository.findByProjectIdOrderByAddedAtAsc(projectId)
                .stream().map(mapper::toProjectMemberDto).toList();
    }

    @Transactional
    public ProjectMemberDto addMember(Long projectId, AddProjectMemberRequest req) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceWrite(p.getWorkspace().getId(), me.getId());

        if (!workspaceMemberRepository.existsByWorkspaceIdAndUserId(p.getWorkspace().getId(), req.userId())) {
            throw new BadRequestException("User must be a member of the workspace before joining this project.");
        }
        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, req.userId())) {
            throw new BadRequestException("User is already a member of this project.");
        }
        User target = userRepository.findById(req.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        ProjectMember pm = new ProjectMember();
        pm.setProject(p);
        pm.setUser(target);
        pm.setProjectRole(req.role() != null ? req.role() : ProjectRole.CONTRIBUTOR);
        pm = projectMemberRepository.save(pm);

        String summary = me.getFullName() + " added " + target.getFullName() + " to project \"" + p.getName() + "\"";
        activityService.log(p.getWorkspace(), p, null, me, "PROJECT_MEMBER_ADDED", "PROJECT_MEMBER", pm.getId(), summary);
        activityService.notifyUser(target, p.getWorkspace(), null, "PROJECT_ASSIGNED", "Added to project", summary);
        return mapper.toProjectMemberDto(pm);
    }

    @Transactional
    public void removeMember(Long projectId, Long memberId) {
        User me = currentUserService.getCurrentUser();
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        currentUserService.requireWorkspaceWrite(p.getWorkspace().getId(), me.getId());
        ProjectMember pm = projectMemberRepository.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Project member not found."));
        projectMemberRepository.delete(pm);
    }

    private ProjectDto toDto(Project p) {
        long total = taskRepository.countByProjectId(p.getId());
        long done = taskRepository.countByProjectIdAndStatus(p.getId(), TaskStatus.DONE);
        long members = projectMemberRepository.findByProjectIdOrderByAddedAtAsc(p.getId()).size();
        return mapper.toProjectDto(p, total, done, members);
    }
}
