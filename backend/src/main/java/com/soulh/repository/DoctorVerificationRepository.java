package com.soulh.repository;

import com.soulh.model.DoctorVerification;
import com.soulh.model.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorVerificationRepository extends JpaRepository<DoctorVerification, Long> {
    List<DoctorVerification> findByStatus(VerificationStatus status);
    java.util.Optional<DoctorVerification> findByDoctor(com.soulh.model.User doctor);
}
