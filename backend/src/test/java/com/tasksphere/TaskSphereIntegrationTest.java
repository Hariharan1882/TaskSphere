package com.tasksphere;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TaskSphereIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String registerAndGetToken(String name, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", name,
                                "email", email,
                                "password", password,
                                "jobTitle", "Engineer"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void fullCollaborationWorkflow_persistsAndEnforcesIsolation() throws Exception {
        // 1. Unauthenticated access blocked
        mockMvc.perform(get("/api/workspaces"))
                .andExpect(status().isUnauthorized());

        // 2. Register owner, teammate, and outsider
        String ownerToken = registerAndGetToken("Alice Lead", "alice@test.io", "Secret@123");
        String memberToken = registerAndGetToken("Bob Dev", "bob@test.io", "Secret@123");
        String outsiderToken = registerAndGetToken("Eve Outsider", "eve@test.io", "Secret@123");

        // 3. Duplicate email rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Alice Clone",
                                "email", "alice@test.io",
                                "password", "Secret@123"
                        ))))
                .andExpect(status().isBadRequest());

        // 4. Login works with correct password
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "alice@test.io",
                                "password", "Secret@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("alice@test.io"));

        // 5. Create workspace
        MvcResult wsRes = mockMvc.perform(post("/api/workspaces")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Core Engineering",
                                "description", "Main product workspace",
                                "colorHex", "#0F766E"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Core Engineering"))
                .andReturn();
        long wsId = objectMapper.readTree(wsRes.getResponse().getContentAsString()).get("id").asLong();

        // 6. Outsider cannot access workspace
        mockMvc.perform(get("/api/workspaces/" + wsId)
                        .header("Authorization", "Bearer " + outsiderToken))
                .andExpect(status().isForbidden());

        // 7. Invite Bob to workspace
        MvcResult inviteRes = mockMvc.perform(post("/api/workspaces/" + wsId + "/members/invite")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "bob@test.io",
                                "role", "MEMBER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long bobUserId = objectMapper.readTree(inviteRes.getResponse().getContentAsString()).get("userId").asLong();

        // 8. Create project
        MvcResult projRes = mockMvc.perform(post("/api/workspaces/" + wsId + "/projects")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "TaskSphere Web",
                                "projectKey", "TSW",
                                "description", "Frontend & API"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.projectKey").value("TSW"))
                .andReturn();
        long projectId = objectMapper.readTree(projRes.getResponse().getContentAsString()).get("id").asLong();

        // 9. Create task assigned to Bob
        MvcResult taskRes = mockMvc.perform(post("/api/projects/" + projectId + "/tasks")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Build Kanban drag and drop",
                                "description", "Ensure moves persist to DB",
                                "priority", "HIGH",
                                "status", "TODO",
                                "assigneeId", bobUserId
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taskKey").value("TSW-1"))
                .andReturn();
        long taskId = objectMapper.readTree(taskRes.getResponse().getContentAsString()).get("id").asLong();

        // 10. Bob received assignment notification
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(2)); // workspace invite + task assigned

        // 11. Move task on Kanban board to IN_PROGRESS
        mockMvc.perform(patch("/api/tasks/" + taskId + "/move")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "IN_PROGRESS",
                                "positionIndex", 0
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        // 12. Add comment
        mockMvc.perform(post("/api/tasks/" + taskId + "/comments")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "content", "Drag-and-drop move is live!"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Drag-and-drop move is live!"));

        // 13. Filter tasks & verify persistence
        MvcResult listRes = mockMvc.perform(get("/api/projects/" + projectId + "/tasks")
                        .header("Authorization", "Bearer " + ownerToken)
                        .param("status", "IN_PROGRESS")
                        .param("priority", "HIGH"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode arr = objectMapper.readTree(listRes.getResponse().getContentAsString());
        assertThat(arr.isArray()).isTrue();
        assertThat(arr.size()).isEqualTo(1);
        assertThat(arr.get(0).get("commentCount").asLong()).isEqualTo(1);

        // 14. Dashboard summary reflects live data
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + ownerToken)
                        .param("workspaceId", String.valueOf(wsId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTasks").value(1))
                .andExpect(jsonPath("$.inProgressTasks").value(1));
    }
}
