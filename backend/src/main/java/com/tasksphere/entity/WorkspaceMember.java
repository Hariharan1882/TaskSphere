package com.tasksphere.entity;

import com.tasksphere.entity.enums.WorkspaceRole;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "workspace_members", uniqueConstraints = {
    @UniqueConstraint(name = "uk_workspace_member", columnNames = {"workspace_id", "user_id"})
})
public class WorkspaceMember {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workspace_id", nullable = false)
    private Workspace workspace;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "member_role", nullable = false, length = 30)
    private WorkspaceRole memberRole = WorkspaceRole.MEMBER;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    @PrePersist
    void onCreate() {
        this.joinedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Workspace getWorkspace() { return workspace; }
    public void setWorkspace(Workspace workspace) { this.workspace = workspace; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public WorkspaceRole getMemberRole() { return memberRole; }
    public void setMemberRole(WorkspaceRole memberRole) { this.memberRole = memberRole; }
    public Instant getJoinedAt() { return joinedAt; }
}
