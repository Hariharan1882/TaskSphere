package com.tasksphere.repository;

import com.tasksphere.entity.Workspace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface WorkspaceRepository extends JpaRepository<Workspace, Long> {
    boolean existsBySlug(String slug);

    @Query("SELECT wm.workspace FROM WorkspaceMember wm WHERE wm.user.id = :userId ORDER BY wm.workspace.createdAt DESC")
    List<Workspace> findAllByMemberUserId(@Param("userId") Long userId);
}
