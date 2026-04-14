package com.soulh.config;

import com.soulh.model.*;
import com.soulh.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * DemoDataInitializer — Seeds realistic demo users, doctors, connections,
 * and chat messages on startup so the app is ready to demo immediately.
 *
 * All demo accounts use password: Demo@1234
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DemoDataInitializer implements ApplicationRunner {

    private final UserRepository userRepo;
    private final ConnectionRequestRepository connectionRepo;
    private final MessageRepository messageRepo;
    private final DoctorVerificationRepository verificationRepo;
    private final com.soulh.repository.PatientVerificationRepository patientVerificationRepo;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // Only seed if DB is empty
        if (userRepo.count() > 0) {
            log.info("Demo data already present — skipping seed.");
            return;
        }

        log.info("🌱 Seeding demo data...");
        String pass = passwordEncoder.encode("Demo@1234");

        // ── Users ───────────────────────────────────────────────────
        User priya = userRepo.save(User.builder()
                .name("Priya Sharma").email("priya@soulh.demo").password(pass)
                .role(Role.USER).illnessCondition("Anxiety and Depression")
                .isPublicProfile(true).isVerified(false).build());

        User aisha = userRepo.save(User.builder()
                .name("Aisha Khan").email("aisha@soulh.demo").password(pass)
                .role(Role.USER).illnessCondition("PCOS and Anxiety")
                .isPublicProfile(true).isVerified(false).build());

        User rahul = userRepo.save(User.builder()
                .name("Rahul Gupta").email("rahul@soulh.demo").password(pass)
                .role(Role.USER).illnessCondition("Type 2 Diabetes")
                .isPublicProfile(true).isVerified(false).build());

        User vikram = userRepo.save(User.builder()
                .name("Vikram Mehta").email("vikram@soulh.demo").password(pass)
                .role(Role.USER).illnessCondition("Chronic Fatigue Syndrome")
                .isPublicProfile(true).isVerified(false).build());

        User neha = userRepo.save(User.builder()
                .name("Neha Patel").email("neha@soulh.demo").password(pass)
                .role(Role.USER).illnessCondition("Lupus")
                .isPublicProfile(true).isVerified(false).build());

        // ── Doctors ─────────────────────────────────────────────────
        User drArjun = userRepo.save(User.builder()
                .name("Dr. Arjun Sharma").email("dr.arjun@soulh.demo").password(pass)
                .role(Role.DOCTOR).illnessCondition(null)
                .isPublicProfile(true).isVerified(true).build()); // already verified

        User drFatima = userRepo.save(User.builder()
                .name("Dr. Fatima Ali").email("dr.fatima@soulh.demo").password(pass)
                .role(Role.DOCTOR).illnessCondition(null)
                .isPublicProfile(true).isVerified(false).build()); // pending

        // ── Admins ──────────────────────────────────────────────────
        User admin = userRepo.save(User.builder()
                .name("SoulH Admin").email("admin@soulh.demo").password(pass)
                .role(Role.ADMIN).illnessCondition(null)
                .isPublicProfile(false).isVerified(true).build());

        // ── Dataset Dummy Doctors (Kaggle Integration) ──────────────
        User drJohn = userRepo.save(User.builder()
                .name("Dr. John Anderson").email("j.anderson@soulh.demo").password(pass)
                .role(Role.DOCTOR).illnessCondition("Neurology")
                .experience(15).qualification("MD, DM Neurology").hospital("Apollo General")
                .isPublicProfile(true).isVerified(true).build());

        User drSarah = userRepo.save(User.builder()
                .name("Dr. Sarah Jenkins").email("s.jenkins@soulh.demo").password(pass)
                .role(Role.DOCTOR).illnessCondition("Rheumatology")
                .experience(8).qualification("MBBS, MD").hospital("City Care Clinic")
                .isPublicProfile(true).isVerified(true).build());

        verificationRepo.save(DoctorVerification.builder().doctor(drJohn).registrationNumber("MED-1100").status(VerificationStatus.APPROVED).build());
        verificationRepo.save(DoctorVerification.builder().doctor(drSarah).registrationNumber("MED-1101").status(VerificationStatus.APPROVED).build());

        // ── Doctor Verifications ─────────────────────────────────────
        verificationRepo.save(DoctorVerification.builder()
                .doctor(drArjun)
                .registrationNumber("MCI-ARJUN-100")
                .status(VerificationStatus.APPROVED).build());

        verificationRepo.save(DoctorVerification.builder()
                .doctor(drFatima)
                .registrationNumber("MCI-FATIMA-200")
                .status(VerificationStatus.PENDING).build());

        // ── Patient Verifications ────────────────────────────────────
        patientVerificationRepo.save(com.soulh.model.PatientVerification.builder()
                .patient(priya)
                .proofUrl("https://dummyimage.com/600x800/0d6b5e/ffffff.png&text=Medical+Report+-+Priya")
                .status(VerificationStatus.PENDING).build());

        patientVerificationRepo.save(com.soulh.model.PatientVerification.builder()
                .patient(aisha)
                .proofUrl("https://dummyimage.com/600x800/dc2626/ffffff.png&text=PCOS+Ultrasound+-+Aisha")
                .status(VerificationStatus.PENDING).build());

        // ── Connections (Accepted) ───────────────────────────────────
        // Priya ↔ Aisha (both have anxiety — great demo)
        connectionRepo.save(ConnectionRequest.builder()
                .sender(priya).receiver(aisha)
                .status(RequestStatus.ACCEPTED).build());

        // Rahul ↔ Vikram
        connectionRepo.save(ConnectionRequest.builder()
                .sender(rahul).receiver(vikram)
                .status(RequestStatus.ACCEPTED).build());

        // Priya ↔ Neha (pending — to show requests tab)
        connectionRepo.save(ConnectionRequest.builder()
                .sender(neha).receiver(priya)
                .status(RequestStatus.PENDING).build());

        // ── Chat Messages between Priya & Aisha ─────────────────────
        List<Object[]> msgs = List.of(
            new Object[]{aisha, priya, "Hi Priya! I saw you also deal with anxiety. How long have you been managing it?"},
            new Object[]{priya, aisha, "Hey Aisha! Almost 3 years now. Some days are better than others 😊 You?"},
            new Object[]{aisha, priya, "Same here. The PCOS makes the anxiety so much worse during certain times of the month..."},
            new Object[]{priya, aisha, "Oh I completely understand! Hormones and anxiety are connected for so many of us."},
            new Object[]{aisha, priya, "Exactly! Have you tried any breathing exercises? I've been doing box breathing lately."},
            new Object[]{priya, aisha, "Yes! 4-7-8 breathing changed my life honestly. That + journaling. Highly recommend 💙"},
            new Object[]{aisha, priya, "I'll try that. Thanks for being so open about this, it really helps knowing someone understands."},
            new Object[]{priya, aisha, "Always here for you! That's what SoulH is for ✨"}
        );

        for (Object[] m : msgs) {
            messageRepo.save(Message.builder()
                    .sender((User) m[0])
                    .receiver((User) m[1])
                    .content((String) m[2])
                    .build());
        }

        // ── Chat Messages between Rahul & Vikram ────────────────────
        List<Object[]> msgs2 = List.of(
            new Object[]{rahul, vikram, "Hey Vikram! Fellow chronic illness warrior here 💪"},
            new Object[]{vikram, rahul, "Hey Rahul! Diabetes and CFS are both invisible illnesses — people don't get it unless they live it."},
            new Object[]{rahul, vikram, "True! How do you manage your energy levels?"},
            new Object[]{vikram, rahul, "Strict sleep schedule + pacing technique. Never overdo it even on good days. You?"},
            new Object[]{rahul, vikram, "Diet management mostly. Low carb keeps my levels stable. It's hard socially though."},
            new Object[]{vikram, rahul, "Totally. People always push food at you at events 😅 Glad I found someone who gets it."}
        );

        for (Object[] m : msgs2) {
            messageRepo.save(Message.builder()
                    .sender((User) m[0])
                    .receiver((User) m[1])
                    .content((String) m[2])
                    .build());
        }

        log.info("✅ Demo data seeded successfully!");
        log.info("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        log.info("Demo Accounts (password for all: Demo@1234)");
        log.info("  👤 priya@soulh.demo   — User, Anxiety");
        log.info("  👤 aisha@soulh.demo   — User, PCOS");
        log.info("  👤 rahul@soulh.demo   — User, Diabetes");
        log.info("  👤 vikram@soulh.demo  — User, CFS");
        log.info("  👤 neha@soulh.demo    — User, Lupus");
        log.info("  👨‍⚕️ dr.arjun@soulh.demo — Doctor ✓ Verified");
        log.info("  👨‍⚕️ dr.fatima@soulh.demo — Doctor ⏳ Pending");
        log.info("  👑 admin@soulh.demo   — Admin");
        log.info("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    }
}
