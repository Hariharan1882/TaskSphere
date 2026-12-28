package com.tasksphere.config;

import com.tasksphere.entity.*;
import com.tasksphere.entity.enums.*;
import com.tasksphere.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final boolean seedEnabled;
    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskItemRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final NotificationRepository notificationRepository;
    private final ActivityLogRepository activityLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            @Value("${app.seed.enabled:true}") boolean seedEnabled,
            UserRepository userRepository,
            WorkspaceRepository workspaceRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskItemRepository taskRepository,
            TaskCommentRepository commentRepository,
            NotificationRepository notificationRepository,
            ActivityLogRepository activityLogRepository,
            PasswordEncoder passwordEncoder) {
        this.seedEnabled = seedEnabled;
        this.userRepository = userRepository;
        this.workspaceRepository = workspaceRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.notificationRepository = notificationRepository;
        this.activityLogRepository = activityLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled || userRepository.count() > 0) {
            return;
        }
        log.info("Seeding initial TaskSphere workspace data...");
        String pw = passwordEncoder.encode("TaskSphere@123");

        User aarav = saveUser("Aarav Mehta", "aarav@tasksphere.io", "Engineering Lead", pw, UserRole.ADMIN);
        User priya = saveUser("Priya Nair", "priya@tasksphere.io", "Product Designer", pw, UserRole.USER);
        User rohan = saveUser("Rohan Verma", "rohan@tasksphere.io", "Backend Architect", pw, UserRole.USER);
        User maya = saveUser("Maya Kapoor", "maya@tasksphere.io", "Mobile Engineer", pw, UserRole.USER);

        Workspace ws = new Workspace();
        ws.setName("TaskSphere Core");
        ws.setSlug("tasksphere-core");
        ws.setDescription("Product engineering, web dashboard, and Android mobile app delivery workspace.");
        ws.setColorHex("#0F766E");
        ws.setOwner(aarav);
        ws = workspaceRepository.save(ws);

        addWsMember(ws, aarav, WorkspaceRole.OWNER);
        addWsMember(ws, priya, WorkspaceRole.ADMIN);
        addWsMember(ws, rohan, WorkspaceRole.MEMBER);
        addWsMember(ws, maya, WorkspaceRole.MEMBER);

        Project web = createProject(ws, aarav, "Web Platform 2.0", "WEB", "#0D9488",
                "Next-gen SaaS workspace dashboard with real-time Kanban sync.", 18, 6);
        Project mobile = createProject(ws, maya, "Android App Launch", "MOB", "#0284C7",
                "Capacitor native Android experience with offline-resilient task updates.", 28, 3);

        for (User u : new User[]{aarav, priya, rohan, maya}) {
            addProjMember(web, u, u.equals(aarav) ? ProjectRole.LEAD : ProjectRole.CONTRIBUTOR);
            addProjMember(mobile, u, u.equals(maya) ? ProjectRole.LEAD : ProjectRole.CONTRIBUTOR);
        }

        TaskItem t1 = addTask(web, "WEB-1", "Design executive light & dark token system",
                "Standardize slate surfaces, teal primary accents, and accessible contrast ratios across all components.",
                TaskStatus.DONE, TaskPriority.HIGH, 0, LocalDate.now().minusDays(2), 6.0, "design,ui", priya, aarav);
        TaskItem t2 = addTask(web, "WEB-2", "Implement JWT authentication & RBAC guards",
                "Stateless Spring Security filter chain with BCrypt password hashing and workspace-scoped permissions.",
                TaskStatus.DONE, TaskPriority.URGENT, 1, LocalDate.now().minusDays(1), 8.0, "backend,security", rohan, aarav);
        TaskItem t3 = addTask(web, "WEB-3", "Build drag-and-drop Kanban board with live sync",
                "Persist column moves immediately in PostgreSQL and broadcast updates over STOMP WebSockets.",
                TaskStatus.IN_PROGRESS, TaskPriority.URGENT, 0, LocalDate.now().plusDays(2), 10.0, "frontend,realtime", aarav, aarav);
        addTask(web, "WEB-4", "Add Swagger/OpenAPI documentation for REST APIs",
                "Expose Bearer JWT security scheme and interactive docs at /swagger-ui.html.",
                TaskStatus.IN_REVIEW, TaskPriority.MEDIUM, 0, LocalDate.now().plusDays(4), 3.0, "docs,api", rohan, aarav);
        addTask(web, "WEB-5", "Create CSV export for filtered project tasks",
                "Allow workspace leads to export active sprint tasks including status, priority, and assignee.",
                TaskStatus.TODO, TaskPriority.MEDIUM, 0, LocalDate.now().plusDays(6), 4.0, "feature,export", priya, aarav);
        addTask(web, "WEB-6", "Set up automated Spring Boot integration tests",
                "Verify registration, JWT login, workspace isolation, and Kanban move persistence.",
                TaskStatus.TODO, TaskPriority.HIGH, 1, LocalDate.now().plusDays(5), 5.0, "qa,testing", rohan, aarav);

        addTask(mobile, "MOB-1", "Configure Capacitor Android project & icons",
                "Set app ID com.tasksphere.app, splash screen, adaptive icons, and safe-area layout.",
                TaskStatus.IN_PROGRESS, TaskPriority.HIGH, 0, LocalDate.now().plusDays(3), 5.0, "android,capacitor", maya, aarav);
        addTask(mobile, "MOB-2", "Add mobile bottom navigation & back-button handling",
                "Smooth thumb-friendly navigation across Dashboard, Projects, Tasks, Team, and Profile.",
                TaskStatus.TODO, TaskPriority.HIGH, 0, LocalDate.now().plusDays(7), 6.0, "mobile,ux", priya, maya);
        addTask(mobile, "MOB-3", "Configure GitHub Actions APK build workflow",
                "Automated Gradle assembleDebug pipeline uploading installable APK artifact.",
                TaskStatus.DONE, TaskPriority.MEDIUM, 0, LocalDate.now().minusDays(1), 3.0, "devops,ci", maya, aarav);

        TaskComment c1 = new TaskComment();
        c1.setTask(t3);
        c1.setAuthor(priya);
        c1.setContent("Spacing and card elevation look crisp in both light and dark modes. Let's keep priority pills subtle.");
        commentRepository.save(c1);

        TaskComment c2 = new TaskComment();
        c2.setTask(t3);
        c2.setAuthor(rohan);
        c2.setContent("WebSocket topic `/topic/projects/{id}` is live and broadcasting moves in under 20ms.");
        commentRepository.save(c2);

        Notification n1 = new Notification();
        n1.setRecipient(aarav);
        n1.setWorkspace(ws);
        n1.setTask(t3);
        n1.setType("COMMENT_ADDED");
        n1.setTitle("New comment on WEB-3");
        n1.setMessage("Rohan Verma: WebSocket topic is live and broadcasting moves in under 20ms.");
        notificationRepository.save(n1);

        logActivity(ws, web, t1, priya, "TASK_UPDATED", "TASK", t1.getId(), "Priya Nair completed WEB-1: Design executive light & dark token system");
        logActivity(ws, web, t2, rohan, "TASK_UPDATED", "TASK", t2.getId(), "Rohan Verma completed WEB-2: Implement JWT authentication & RBAC guards");
        logActivity(ws, web, t3, aarav, "TASK_MOVED", "TASK", t3.getId(), "Aarav Mehta moved WEB-3 to IN_PROGRESS");
        log.info("TaskSphere seed completed! Demo login: aarav@tasksphere.io / TaskSphere@123");
    }

    private User saveUser(String name, String email, String title, String pwHash, UserRole role) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setJobTitle(title);
        u.setPasswordHash(pwHash);
        u.setRole(role);
        return userRepository.save(u);
    }

    private void addWsMember(Workspace ws, User u, WorkspaceRole role) {
        WorkspaceMember m = new WorkspaceMember();
        m.setWorkspace(ws);
        m.setUser(u);
        m.setMemberRole(role);
        workspaceMemberRepository.save(m);
    }

    private Project createProject(Workspace ws, User creator, String name, String key, String color,
                                  String desc, int dueInDays, int seq) {
        Project p = new Project();
        p.setWorkspace(ws);
        p.setCreatedBy(creator);
        p.setName(name);
        p.setProjectKey(key);
        p.setColorHex(color);
        p.setDescription(desc);
        p.setDueDate(LocalDate.now().plusDays(dueInDays));
        p.setTaskSeq(seq);
        return projectRepository.save(p);
    }

    private void addProjMember(Project p, User u, ProjectRole role) {
        ProjectMember pm = new ProjectMember();
        pm.setProject(p);
        pm.setUser(u);
        pm.setProjectRole(role);
        projectMemberRepository.save(pm);
    }

    private TaskItem addTask(Project p, String key, String title, String desc, TaskStatus status,
                             TaskPriority priority, int pos, LocalDate due, Double hours, String labels,
                             User assignee, User reporter) {
        TaskItem t = new TaskItem();
        t.setProject(p);
        t.setTaskKey(key);
        t.setTitle(title);
        t.setDescription(desc);
        t.setStatus(status);
        t.setPriority(priority);
        t.setPositionIndex(pos);
        t.setDueDate(due);
        t.setEstimatedHours(hours);
        t.setLabels(labels);
        t.setAssignee(assignee);
        t.setReporter(reporter);
        return taskRepository.save(t);
    }

    private void logActivity(Workspace ws, Project p, TaskItem t, User actor,
                             String action, String entityType, Long entityId, String summary) {
        ActivityLog a = new ActivityLog();
        a.setWorkspace(ws);
        a.setProject(p);
        a.setTask(t);
        a.setActor(actor);
        a.setAction(action);
        a.setEntityType(entityType);
        a.setEntityId(entityId);
        a.setSummary(summary);
        activityLogRepository.save(a);
    }
}
