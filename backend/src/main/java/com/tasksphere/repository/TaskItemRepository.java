package com.tasksphere.repository;

import com.tasksphere.entity.TaskItem;
import com.tasksphere.entity.enums.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.List;

public interface TaskItemRepository extends JpaRepository<TaskItem, Long>, JpaSpecificationExecutor<TaskItem> {
    List<TaskItem> findByProjectIdOrderByPositionIndexAscCreatedAtAsc(Long projectId);
    List<TaskItem> findByProjectIdAndStatusOrderByPositionIndexAscCreatedAtAsc(Long projectId, TaskStatus status);
    long countByProjectId(Long projectId);
    long countByProjectIdAndStatus(Long projectId, TaskStatus status);
    List<TaskItem> findByProjectWorkspaceIdOrderByUpdatedAtDesc(Long workspaceId);
    long countByProjectWorkspaceId(Long workspaceId);
    long countByProjectWorkspaceIdAndStatus(Long workspaceId, TaskStatus status);
    long countByAssigneeIdAndStatusNot(Long assigneeId, TaskStatus status);
}
