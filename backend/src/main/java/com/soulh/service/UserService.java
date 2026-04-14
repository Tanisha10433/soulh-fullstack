package com.soulh.service;

import com.soulh.model.User;
import com.soulh.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * UserService — Business logic for user profile and search.
 */
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public User getByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public User getById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public List<User> searchByCondition(String condition) {
        return userRepository.findByIllnessConditionContainingIgnoreCaseAndIsPublicProfileTrue(condition);
    }

    public User updateProfile(String email, String illnessCondition, boolean isPublicProfile) {
        User user = getByEmail(email);
        if (illnessCondition != null) user.setIllnessCondition(illnessCondition);
        user.setPublicProfile(isPublicProfile);
        return userRepository.save(user);
    }

    public List<User> discoverPeers(User user) {
        if (user.getIllnessCondition() == null) return List.of();
        return userRepository.findByRoleAndIllnessConditionAndIdNotAndIsPublicProfileTrue(
            com.soulh.model.Role.USER, 
            user.getIllnessCondition(), 
            user.getId()
        );
    }
}
