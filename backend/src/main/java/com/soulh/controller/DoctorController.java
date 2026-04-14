package com.soulh.controller;

import com.soulh.model.DoctorVerification;
import com.soulh.service.DoctorVerificationService;
import com.soulh.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/doctor")
@CrossOrigin
@RequiredArgsConstructor
public class DoctorController {

    private final DoctorVerificationService verificationService;
    private final UserService userService;

    @PostMapping("/verify")
    public ResponseEntity<?> submitVerification(
            @AuthenticationPrincipal UserDetails ud,
            @RequestBody Map<String, String> body) {
        var doctor = userService.getByEmail(ud.getUsername());
        return ResponseEntity.ok(verificationService.submit(doctor, body.get("registrationNumber")));
    }

    @GetMapping("/status")
    public ResponseEntity<DoctorVerification> getStatus(@AuthenticationPrincipal UserDetails ud) {
        var doctor = userService.getByEmail(ud.getUsername());
        DoctorVerification v = verificationService.getVerificationForDoctor(doctor);
        if (v == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(v);
    }

    // --- PATIENT VERIFICATION (Doctor checks Patients) ---
    private final com.soulh.repository.PatientVerificationRepository patientVerificationRepository;
    private final com.soulh.repository.UserRepository userRepository;

    @GetMapping("/dashboard-stats")
    public ResponseEntity<Map<String, Long>> getDashboardStats() {
        long totalPatients = userRepository.countByRole(com.soulh.model.Role.USER);
        long pendingRequests = patientVerificationRepository.countByStatus(com.soulh.model.VerificationStatus.PENDING);
        long approvedUsers = userRepository.countByRoleAndIsVerifiedTrue(com.soulh.model.Role.USER);

        return ResponseEntity.ok(Map.of(
            "totalPatients", totalPatients,
            "pendingRequests", pendingRequests,
            "approvedUsers", approvedUsers
        ));
    }

    @GetMapping("/patient-verifications")
    public ResponseEntity<?> getPendingPatients() {
        return ResponseEntity.ok(patientVerificationRepository.findByStatus(com.soulh.model.VerificationStatus.PENDING));
    }

    @GetMapping("/patient-history")
    public ResponseEntity<?> getPatientHistory() {
        return ResponseEntity.ok(patientVerificationRepository.findByStatusNot(com.soulh.model.VerificationStatus.PENDING));
    }

    @PatchMapping("/verify-patient/{id}")
    public ResponseEntity<?> updatePatientVerification(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        var pv = patientVerificationRepository.findById(id).orElseThrow();
        boolean approve = "APPROVE".equalsIgnoreCase(body.get("action"));
        pv.setStatus(approve ? com.soulh.model.VerificationStatus.APPROVED : com.soulh.model.VerificationStatus.REJECTED);
        patientVerificationRepository.save(pv);
        
        if (approve) {
            com.soulh.model.User patient = pv.getPatient();
            patient.setVerified(true);
            userRepository.save(patient);
        }
        return ResponseEntity.ok(Map.of("status", pv.getStatus().name()));
    }
}
