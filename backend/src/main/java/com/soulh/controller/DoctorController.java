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
}
