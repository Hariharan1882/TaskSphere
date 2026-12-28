package com.tasksphere.service;

import com.tasksphere.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final Set<String> BLOCKED_EXTENSIONS = Set.of(
            "exe", "bat", "cmd", "sh", "ps1", "msi", "js", "jar", "php", "py", "com", "scr"
    );

    private final Path rootDir;

    public FileStorageService(@Value("${app.storage.upload-dir}") String uploadDir) {
        this.rootDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize upload directory: " + this.rootDir, ex);
        }
    }

    public StoredFile store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Cannot upload an empty file.");
        }
        String original = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file");
        if (original.contains("..")) {
            throw new BadRequestException("Invalid file name.");
        }
        String ext = "";
        int dot = original.lastIndexOf('.');
        if (dot >= 0 && dot < original.length() - 1) {
            ext = original.substring(dot + 1).toLowerCase();
        }
        if (BLOCKED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Executable or script files are not allowed for security reasons.");
        }
        String storedName = UUID.randomUUID() + (ext.isEmpty() ? "" : "." + ext);
        Path target = this.rootDir.resolve(storedName).normalize();
        if (!target.startsWith(this.rootDir)) {
            throw new BadRequestException("Invalid storage path.");
        }
        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile(original, storedName, target.toString());
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded file.", ex);
        }
    }

    public Resource loadAsResource(String storedName) {
        try {
            Path filePath = this.rootDir.resolve(storedName).normalize();
            if (!filePath.startsWith(this.rootDir)) {
                throw new BadRequestException("Invalid file path.");
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
            throw new BadRequestException("Attachment file is no longer available on disk.");
        } catch (MalformedURLException ex) {
            throw new BadRequestException("Invalid attachment path.");
        }
    }

    public void deleteIfExists(String storedName) {
        try {
            Path filePath = this.rootDir.resolve(storedName).normalize();
            if (filePath.startsWith(this.rootDir)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
        }
    }

    public record StoredFile(String originalName, String storedName, String storagePath) {}
}
