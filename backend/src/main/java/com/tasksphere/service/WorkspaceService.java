package com.tasksphere.service;

import com.tasksphere.dto.request.DomainRequests.*;
import com.tasksphere.dto.response.ApiResponses.*;
import com.tasksphere.entity.*;
import com.tasksphere.entity.enums.WorkspaceRole;
import com.tasksphere.exception.BadRequestException;
import com.tasksphere.exception.ForbiddenException;
import com.tasksphere.exception.ResourceNotFoundException;
import com.tasksphere.repository.*;
import com.tasksphere.websocket.RealtimePublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class WorkspaceService {
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository memberRepository;
    private final ProjectRepository projectRepository;
    private final TaskItemRepository taskRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final ActivityNotificationService activityService;
    private final RealtimePublisher realtimePublisher;
    private final DtoMapper mapper;

    public WorkspaceService(
            WorkspaceRepository workspaceRepository,
            WorkspaceMemberRepository memberRepository,
            ProjectRepository projectRepository,
            TaskItemRepository taskRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService,
            ActivityNotificationService activityService,
            RealtimePublisher realtimePublisher,
            DtoMapper mapper) {
        this.workspaceRepository = workspaceRepository;
        this.memberRepository = memberRepository;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
        this.realtimePublisher = realtimePublisher;
        this.mapper = mapper;
    }

    public List<WorkspaceDto> listMyWorkspaces() {
        User me = currentUserService.getCurrentUser();
        return workspaceRepository.findAllByMemberUserId(me.getId()).stream().map(w -> {
            WorkspaceRole role = memberRepository.findByWorkspaceIdAndUserId(w.getId(), me.getId())
                    .map(WorkspaceMember::getMemberRole).orElse(WorkspaceRole.VIEWER);
            return mapper.toWorkspaceDto(
                    w, role,
                    memberRepository.countByWorkspaceId(w.getId()),
                    projectRepository.countByWorkspaceId(w.getId()),
                    taskRepository.countByProjectWorkspaceId(w.getId())
            );
        }).toList();
    }

    public WorkspaceDto getWorkspace(Long id) {
        User me = currentUserService.getCurrentUser();
        WorkspaceMember myMembership = currentUserService.requireWorkspaceMember(id, me.getId());
        Workspace w = myMembership.getWorkspace();
        return mapper.toWorkspaceDto(
                w, myMembership.getMemberRole(),
                memberRepository.countByWorkspaceId(w.getId()),
                projectRepository.countByWorkspaceId(w.getId()),
                taskRepository.countByProjectWorkspaceId(w.getId())
        );
    }

    @Transactional
    public WorkspaceDto createWorkspace(WorkspaceRequest req) {
        User me = currentUserService.getCurrentUser();
        Workspace w = new Workspace();
        w.setName(req.name().trim());
        w.setSlug(generateUniqueSlug(req.name()));
        w.setDescription(req.description() != null ? req.description().trim() : null);
        w.setColorHex(req.colorHex() != null && !req.colorHex().isBlank() ? req.colorHex().trim() : "#0F766E");
        w.setOwner(me);
        w = workspaceRepository.save(w);

        WorkspaceMember owner = new WorkspaceMember();
        owner.setWorkspace(w);
        owner.setUser(me);
        owner.setMemberRole(WorkspaceRole.OWNER);
        memberRepository.save(owner);

        activityService.log(w, null, null, me, "WORKSPACE_CREATED", "WORKSPACE", w.getId(),
                me.getFullName() + " created workspace \"" + w.getName() + "\"");

        return mapper.toWorkspaceDto(w, WorkspaceRole.OWNER, 1, 0, 0);
    }

    @Transactional
    public WorkspaceDto updateWorkspace(Long id, WorkspaceRequest req) {
        User me = currentUserService.getCurrentUser();
        WorkspaceMember myMembership = currentUserService.requireWorkspaceAdmin(id, me.getId());
        Workspace w = myMembership.getWorkspace();
        w.setName(req.name().trim());
        w.setDescription(req.description() != null ? req.description().trim() : null);
        if (req.colorHex() != null && !req.colorHex().isBlank()) {
            w.setColorHex(req.colorHex().trim());
        }
        w = workspaceRepository.save(w);
        activityService.log(w, null, null, me, "WORKSPACE_UPDATED", "WORKSPACE", w.getId(),
                me.getFullName() + " updated workspace \"" + w.getName() + "\"");
        return mapper.toWorkspaceDto(w, myMembership.getMemberRole(),
                memberRepository.countByWorkspaceId(id),
                projectRepository.countByWorkspaceId(id),
                taskRepository.countByProjectWorkspaceId(id));
    }

    @Transactional
    public void deleteWorkspace(Long id) {
        User me = currentUserService.getCurrentUser();
        WorkspaceMember m = currentUserService.requireWorkspaceMember(id, me.getId());
        if (m.getMemberRole() != WorkspaceRole.OWNER) {
            throw new ForbiddenException("Only the workspace owner can delete this workspace.");
        }
        workspaceRepository.deleteById(id);
    }

    public List<WorkspaceMemberDto> listMembers(Long workspaceId) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceMember(workspaceId, me.getId());
        return memberRepository.findByWorkspaceIdOrderByJoinedAtAsc(workspaceId)
                .stream().map(mapper::toWorkspaceMemberDto).toList();
    }

    @Transactional
    public WorkspaceMemberDto inviteMember(Long workspaceId, InviteMemberRequest req) {
        User me = currentUserService.getCurrentUser();
        WorkspaceMember actorMembership = currentUserService.requireWorkspaceAdmin(workspaceId, me.getId());
        Workspace w = actorMembership.getWorkspace();

        User invitee = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No registered TaskSphere user found with email " + req.email() + ". Ask them to register first."));

        if (memberRepository.existsByWorkspaceIdAndUserId(workspaceId, invitee.getId())) {
            throw new BadRequestException(invitee.getFullName() + " is already a member of this workspace.");
        }

        WorkspaceRole role = req.role() != null && req.role() != WorkspaceRole.OWNER ? req.role() : WorkspaceRole.MEMBER;
        WorkspaceMember wm = new WorkspaceMember();
        wm.setWorkspace(w);
        wm.setUser(invitee);
        wm.setMemberRole(role);
        wm = memberRepository.save(wm);

        String summary = me.getFullName() + " added " + invitee.getFullName() + " to " + w.getName() + " as " + role;
        activityService.log(w, null, null, me, "MEMBER_INVITED", "WORKSPACE_MEMBER", wm.getId(), summary);
        activityService.notifyUser(invitee, w, null, "WORKSPACE_INVITE",
                "Added to workspace", summary);

        WorkspaceMemberDto dto = mapper.toWorkspaceMemberDto(wm);
        realtimePublisher.publishProjectEvent("MEMBER_ADDED", workspaceId, null, null, summary, dto);
        return dto;
    }

    @Transactional
    public WorkspaceMemberDto updateMemberRole(Long workspaceId, Long memberId, UpdateMemberRoleRequest req) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceAdmin(workspaceId, me.getId());
        WorkspaceMember wm = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace member not found."));
        if (!wm.getWorkspace().getId().equals(workspaceId)) {
            throw new ForbiddenException("Member does not belong to this workspace.");
        }
        if (wm.getMemberRole() == WorkspaceRole.OWNER) {
            throw new BadRequestException("Cannot change the workspace owner's role.");
        }
        if (req.role() == WorkspaceRole.OWNER) {
            throw new BadRequestException("Cannot promote another member to OWNER directly.");
        }
        wm.setMemberRole(req.role());
        wm = memberRepository.save(wm);
        activityService.log(wm.getWorkspace(), null, null, me, "MEMBER_ROLE_UPDATED", "WORKSPACE_MEMBER", wm.getId(),
                me.getFullName() + " changed " + wm.getUser().getFullName() + "'s role to " + req.role());
        return mapper.toWorkspaceMemberDto(wm);
    }

    @Transactional
    public void removeMember(Long workspaceId, Long memberId) {
        User me = currentUserService.getCurrentUser();
        currentUserService.requireWorkspaceAdmin(workspaceId, me.getId());
        WorkspaceMember wm = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace member not found."));
        if (!wm.getWorkspace().getId().equals(workspaceId)) {
            throw new ForbiddenException("Member does not belong to this workspace.");
        }
        if (wm.getMemberRole() == WorkspaceRole.OWNER) {
            throw new BadRequestException("The workspace owner cannot be removed.");
        }
        memberRepository.delete(wm);
        activityService.log(wm.getWorkspace(), null, null, me, "MEMBER_REMOVED", "WORKSPACE_MEMBER", memberId,
                me.getFullName() + " removed " + wm.getUser().getFullName() + " from the workspace");
    }

    private String generateUniqueSlug(String name) {
        String base = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("[^\\w\\s-]", "")
                .trim().toLowerCase(Locale.ROOT)
                .replaceAll("[\\s_-]+", "-");
        if (base.isEmpty()) base = "workspace";
        String candidate = base;
        int suffix = 1;
        while (workspaceRepository.existsBySlug(candidate)) {
            candidate = base + "-" + (++suffix);
        }
        return candidate;
    }
}
