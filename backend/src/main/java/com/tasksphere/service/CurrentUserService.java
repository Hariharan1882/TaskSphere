package com.tasksphere.service;

import com.tasksphere.entity.User;
import com.tasksphere.entity.WorkspaceMember;
import com.tasksphere.entity.enums.WorkspaceRole;
import com.tasksphere.exception.ForbiddenException;
import com.tasksphere.exception.ResourceNotFoundException;
import com.tasksphere.repository.UserRepository;
import com.tasksphere.repository.WorkspaceMemberRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {
    private final UserRepository userRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;

    public CurrentUserService(UserRepository userRepository, WorkspaceMemberRepository workspaceMemberRepository) {
        this.userRepository = userRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
    }

    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            throw new ForbiddenException("Authentication required.");
        }
        String email = auth.getName();
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
    }

    public WorkspaceMember requireWorkspaceMember(Long workspaceId, Long userId) {
        return workspaceMemberRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new ForbiddenException("You do not have access to this workspace."));
    }

    public WorkspaceMember requireWorkspaceAdmin(Long workspaceId, Long userId) {
        WorkspaceMember member = requireWorkspaceMember(workspaceId, userId);
        if (member.getMemberRole() != WorkspaceRole.OWNER && member.getMemberRole() != WorkspaceRole.ADMIN) {
            throw new ForbiddenException("Workspace owner or admin permission is required.");
        }
        return member;
    }

    public void requireWorkspaceWrite(Long workspaceId, Long userId) {
        WorkspaceMember member = requireWorkspaceMember(workspaceId, userId);
        if (member.getMemberRole() == WorkspaceRole.VIEWER) {
            throw new ForbiddenException("Viewers have read-only access in this workspace.");
        }
    }
}
