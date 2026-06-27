package com.velocity.busreservation.repository;

import com.velocity.busreservation.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByPassengerEmailIgnoreCaseOrderByBookingDateDescCreatedAtDesc(String email);
    List<Booking> findByBusIdAndBookingDateAndStatus(Long busId, String bookingDate, String status);
}
