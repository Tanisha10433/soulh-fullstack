package com.soulh.repository;

import com.soulh.model.ConnectionRequest;
import com.soulh.model.RequestStatus;
import com.soulh.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConnectionRequestRepository extends JpaRepository<ConnectionRequest, Long> {

    // JOIN FETCH sender+receiver in ONE query — prevents N+1 selects
    @Query("SELECT r FROM ConnectionRequest r JOIN FETCH r.sender JOIN FETCH r.receiver " +
           "WHERE r.receiver = :user AND r.status = :status")
    List<ConnectionRequest> findPendingForUser(@Param("user") User user, @Param("status") RequestStatus status);

    @Query("SELECT r FROM ConnectionRequest r JOIN FETCH r.sender JOIN FETCH r.receiver " +
           "WHERE (r.sender = :user OR r.receiver = :user) AND r.status = :status")
    List<ConnectionRequest> findAcceptedForUser(@Param("user") User user, @Param("status") RequestStatus status);

    @Query("SELECT r FROM ConnectionRequest r JOIN FETCH r.sender JOIN FETCH r.receiver " +
           "WHERE r.sender = :user OR r.receiver = :user")
    List<ConnectionRequest> findAllForUser(@Param("user") User user);

    Optional<ConnectionRequest> findBySenderAndReceiver(User sender, User receiver);
    boolean existsBySenderAndReceiver(User sender, User receiver);
}
