package com.tasksphere.repository;

import com.tasksphere.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByWorkspaceIdOrderByCreatedAtDesc(Long workspaceId);
    boolean existsByWorkspaceIdAndProjectKeyIgnoreCase(Long workspaceId, String projectKey);
    long countByWorkspaceId(Long workspaceId);
}
