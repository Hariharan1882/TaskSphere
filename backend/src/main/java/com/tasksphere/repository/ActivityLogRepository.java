package com.tasksphere.repository;

import com.tasksphere.entity.ActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findTop50ByWorkspaceIdOrderByCreatedAtDesc(Long workspaceId);
    List<ActivityLog> findTop50ByProjectIdOrderByCreatedAtDesc(Long projectId);
    List<ActivityLog> findTop50ByTaskIdOrderByCreatedAtDesc(Long taskId);
}
