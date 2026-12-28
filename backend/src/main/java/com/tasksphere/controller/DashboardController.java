package com.tasksphere.controller;

import com.tasksphere.dto.response.ApiResponses.DashboardSummaryDto;
import com.tasksphere.dto.response.ApiResponses.NotificationDto;
import com.tasksphere.service.ActivityNotificationService;
import com.tasksphere.service.DashboardService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@Tag(name = "Dashboard & Notifications")
public class DashboardController {
    private final DashboardService dashboardService;
    private final ActivityNotificationService notificationService;

    public DashboardController(DashboardService dashboardService, ActivityNotificationService notificationService) {
        this.dashboardService = dashboardService;
        this.notificationService = notificationService;
    }

    @GetMapping("/dashboard/summary")
    public DashboardSummaryDto summary(@RequestParam(required = false) Long workspaceId) {
        return dashboardService.getSummary(workspaceId);
    }

    @GetMapping("/notifications")
    public List<NotificationDto> myNotifications() {
        return notificationService.myNotifications();
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", notificationService.myUnreadCount());
    }

    @PatchMapping("/notifications/{id}/read")
    public NotificationDto markRead(@PathVariable Long id) {
        return notificationService.markRead(id);
    }

    @PostMapping("/notifications/read-all")
    public ResponseEntity<Map<String, String>> markAllRead() {
        notificationService.markAllRead();
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read."));
    }
}
