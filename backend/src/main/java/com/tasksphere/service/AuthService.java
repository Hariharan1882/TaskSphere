package com.tasksphere.service;

import com.tasksphere.dto.request.AuthRequests.*;
import com.tasksphere.dto.response.ApiResponses.AuthResponse;
import com.tasksphere.dto.response.ApiResponses.UserDto;
import com.tasksphere.entity.User;
import com.tasksphere.entity.enums.UserRole;
import com.tasksphere.exception.BadRequestException;
import com.tasksphere.repository.UserRepository;
import com.tasksphere.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final DtoMapper mapper;
    private final CurrentUserService currentUserService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            DtoMapper mapper,
            CurrentUserService currentUserService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BadRequestException("An account with this email already exists.");
        }
        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setJobTitle(req.jobTitle() != null ? req.jobTitle().trim() : "Team Member");
        user.setRole(UserRole.USER);
        user = userRepository.save(user);

        String token = jwtService.generateToken(user.getEmail(), user.getId(), user.getRole().name());
        return new AuthResponse(token, "Bearer", mapper.toUserDto(user));
    }

    public AuthResponse login(LoginRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, req.password()));
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BadRequestException("Invalid email or password."));
        String token = jwtService.generateToken(user.getEmail(), user.getId(), user.getRole().name());
        return new AuthResponse(token, "Bearer", mapper.toUserDto(user));
    }

    public UserDto me() {
        return mapper.toUserDto(currentUserService.getCurrentUser());
    }

    @Transactional
    public UserDto updateProfile(UpdateProfileRequest req) {
        User user = currentUserService.getCurrentUser();
        user.setFullName(req.fullName().trim());
        if (req.jobTitle() != null) user.setJobTitle(req.jobTitle().trim());
        if (req.avatarUrl() != null) user.setAvatarUrl(req.avatarUrl().trim());
        return mapper.toUserDto(userRepository.save(user));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest req) {
        User user = currentUserService.getCurrentUser();
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }
}
