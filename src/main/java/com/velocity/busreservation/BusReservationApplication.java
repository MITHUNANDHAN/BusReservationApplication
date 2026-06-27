package com.velocity.busreservation;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class BusReservationApplication {
    public static void main(String[] args) {
        SpringApplication.run(BusReservationApplication.class, args);
        System.out.println("==================================================");
        System.out.println("🚀 VeloCity Bus Reservation System is running!");
        System.out.println("🔗 Open your browser at: http://localhost:8080/index.html");
        System.out.println("==================================================");
    }
}
