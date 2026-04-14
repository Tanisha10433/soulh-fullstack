package com.soulh.repository;

import com.soulh.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    // Used by search feature — finds public profiles matching a condition keyword
    List<User> findByIllnessConditionContainingIgnoreCaseAndIsPublicProfileTrue(String condition);
}
