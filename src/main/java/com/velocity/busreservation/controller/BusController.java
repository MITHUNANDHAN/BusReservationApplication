package com.velocity.busreservation.controller;

import com.velocity.busreservation.model.Booking;
import com.velocity.busreservation.model.Bus;
import com.velocity.busreservation.repository.BookingRepository;
import com.velocity.busreservation.repository.BusRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class BusController {

    @Autowired
    private BusRepository busRepository;

    @Autowired
    private BookingRepository bookingRepository;

    // Database Seeder - Auto-run on startup if no buses exist
    @PostConstruct
    public void seedDatabase() {
        if (busRepository.count() == 0) {
            System.out.println("🌱 Database is empty. Seeding initial bus routes...");
            List<Bus> seedBuses = Arrays.asList(
                new Bus("KA-01-F-1234", "GreenLine Travels", "Bangalore", "Chennai", "06:00:00", "12:30:00", 850.00, 40, "AC Seater"),
                new Bus("KA-01-F-5678", "National Express", "Bangalore", "Chennai", "14:30:00", "21:00:00", 950.00, 40, "Luxury AC Sleeper"),
                new Bus("KA-01-F-9999", "KRS Travels", "Bangalore", "Chennai", "22:00:00", "05:30:00", 1200.00, 36, "Multi-Axle Scania AC Sleeper"),
                
                new Bus("TN-07-AS-2233", "GreenLine Travels", "Chennai", "Bangalore", "07:00:00", "13:30:00", 850.00, 40, "AC Seater"),
                new Bus("TN-07-AS-4455", "National Express", "Chennai", "Bangalore", "21:30:00", "04:30:00", 1100.00, 36, "Multi-Axle Volvo AC Sleeper"),
                
                new Bus("MH-12-Q-9876", "Neeta Travels", "Mumbai", "Pune", "08:00:00", "11:30:00", 450.00, 40, "AC Seater"),
                new Bus("MH-12-Q-5432", "Purple Travels", "Mumbai", "Pune", "13:00:00", "16:30:00", 400.00, 40, "Non-AC Seater"),
                new Bus("MH-12-Q-1111", "Shivneri Express", "Mumbai", "Pune", "18:30:00", "21:45:00", 600.00, 40, "Volvo AC Seater"),
                
                new Bus("MH-14-AA-7777", "Neeta Travels", "Pune", "Mumbai", "06:30:00", "10:00:00", 450.00, 40, "AC Seater"),
                new Bus("MH-14-AA-8888", "Shivneri Express", "Pune", "Mumbai", "17:00:00", "20:15:00", 600.00, 40, "Volvo AC Seater"),
                
                new Bus("DL-01-P-8888", "Zingbus", "Delhi", "Jaipur", "05:30:00", "11:00:00", 700.00, 40, "AC Seater"),
                new Bus("DL-01-P-9999", "IntrCity SmartBus", "Delhi", "Jaipur", "13:00:00", "19:00:00", 800.00, 40, "Premium AC Sleeper"),
                new Bus("DL-01-P-1122", "Rathore Travels", "Delhi", "Jaipur", "23:30:00", "05:00:00", 950.00, 36, "Volvo AC Sleeper"),
                
                new Bus("RJ-14-PC-4444", "Zingbus", "Jaipur", "Delhi", "09:00:00", "14:30:00", 700.00, 40, "AC Seater"),
                new Bus("RJ-14-PC-5555", "IntrCity SmartBus", "Jaipur", "Delhi", "22:15:00", "03:45:00", 900.00, 36, "Premium AC Sleeper"),
                
                new Bus("KA-03-M-1122", "SRS Travels", "Bangalore", "Hyderabad", "21:00:00", "06:30:00", 1300.00, 36, "Volvo AC Sleeper"),
                new Bus("AP-02-B-5566", "Orange Tours", "Hyderabad", "Bangalore", "21:30:00", "07:00:00", 1400.00, 36, "Volvo AC Sleeper")
            );
            busRepository.saveAll(seedBuses);
            System.out.println("✅ Seeding completed successfully. " + seedBuses.size() + " buses added.");
        }
    }

    // 1. Search Buses
    @GetMapping("/buses/search")
    public ResponseEntity<?> searchBuses(
            @RequestParam String source,
            @RequestParam String destination,
            @RequestParam String date) {
        
        if (source == null || destination == null || date == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Source, destination and date are required parameters."));
        }

        List<Bus> buses = busRepository.findBySourceIgnoreCaseAndDestinationIgnoreCase(source.trim(), destination.trim());
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Bus bus : buses) {
            List<Integer> bookedSeats = getBookedSeatNumbers(bus.getId(), date);
            int availableSeats = bus.getTotalSeats() - bookedSeats.size();

            Map<String, Object> map = new HashMap<>();
            map.put("id", bus.getId());
            map.put("bus_number", bus.getBusNumber());
            map.put("name", bus.getName());
            map.put("source", bus.getSource());
            map.put("destination", bus.getDestination());
            map.put("departure_time", bus.getDepartureTime());
            map.put("arrival_time", bus.getArrivalTime());
            map.put("fare", bus.getFare());
            map.put("total_seats", bus.getTotalSeats());
            map.put("type", bus.getType());
            map.put("available_seats", availableSeats);

            responseList.add(map);
        }

        return ResponseEntity.ok(responseList);
    }

    // 2. Get Booked Seats for a Bus
    @GetMapping("/buses/{id}/seats")
    public ResponseEntity<?> getSeats(
            @PathVariable Long id,
            @RequestParam String date) {
        
        if (date == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Date is required."));
        }

        List<Integer> bookedSeats = getBookedSeatNumbers(id, date);
        return ResponseEntity.ok(Map.of("bookedSeats", bookedSeats));
    }

    // Helper to extract seat numbers
    private List<Integer> getBookedSeatNumbers(Long busId, String date) {
        List<Booking> activeBookings = bookingRepository.findByBusIdAndBookingDateAndStatus(busId, date, "booked");
        List<Integer> seatList = new ArrayList<>();
        for (Booking booking : activeBookings) {
            if (booking.getSeatNumbers() != null && !booking.getSeatNumbers().trim().isEmpty()) {
                String[] seats = booking.getSeatNumbers().split(",");
                for (String seat : seats) {
                    try {
                        seatList.add(Integer.parseInt(seat.trim()));
                    } catch (NumberFormatException e) {
                        // ignore malformed numbers
                    }
                }
            }
        }
        return seatList;
    }

    // 3. Create a Booking (Transactional to handle concurrency)
    @PostMapping("/bookings")
    @Transactional
    public ResponseEntity<?> createBooking(@RequestBody Map<String, Object> payload) {
        try {
            Long busId = Long.valueOf(payload.get("busId").toString());
            String passengerName = payload.get("passengerName").toString();
            String passengerEmail = payload.get("passengerEmail").toString();
            String bookingDate = payload.get("bookingDate").toString();
            double totalAmount = Double.parseDouble(payload.get("totalAmount").toString());
            
            List<?> seatListRaw = (List<?>) payload.get("seatNumbers");
            if (seatListRaw == null || seatListRaw.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "seatNumbers must be a non-empty array."));
            }

            // Parse and sort seat numbers
            List<Integer> requestedSeats = new ArrayList<>();
            for (Object seatObj : seatListRaw) {
                requestedSeats.add(Integer.parseInt(seatObj.toString()));
            }
            Collections.sort(requestedSeats);

            // Check if bus exists
            Optional<Bus> busOpt = busRepository.findById(busId);
            if (busOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Bus not found."));
            }
            Bus bus = busOpt.get();

            // Lock check: check if seats are already occupied
            List<Integer> currentlyBooked = getBookedSeatNumbers(busId, bookingDate);
            List<Integer> overlapping = new ArrayList<>();
            for (Integer seat : requestedSeats) {
                if (currentlyBooked.contains(seat)) {
                    overlapping.add(seat);
                }
            }

            if (!overlapping.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Seats " + overlapping + " are already booked."));
            }

            // Verify seats are in range
            for (Integer seat : requestedSeats) {
                if (seat < 1 || seat > bus.getTotalSeats()) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Seat " + seat + " is out of range."));
                }
            }

            // Convert seat list back to comma separated String
            StringBuilder seatsStr = new StringBuilder();
            for (int i = 0; i < requestedSeats.size(); i++) {
                seatsStr.append(requestedSeats.get(i));
                if (i < requestedSeats.size() - 1) {
                    seatsStr.append(",");
                }
            }

            // Create booking object
            Booking booking = new Booking(busId, passengerName, passengerEmail, seatsStr.toString(), bookingDate, totalAmount);
            bookingRepository.save(booking);

            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "message", "Booking successful!",
                    "booking", booking
            ));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload: " + e.getMessage()));
        }
    }

    // 4. Get User Bookings by Email
    @GetMapping("/bookings/user/{email}")
    public ResponseEntity<?> getUserBookings(@PathVariable String email) {
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email is required."));
        }

        List<Booking> bookings = bookingRepository.findByPassengerEmailIgnoreCaseOrderByBookingDateDescCreatedAtDesc(email.trim());
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Booking booking : bookings) {
            Optional<Bus> busOpt = busRepository.findById(booking.getBusId());
            String busName = "Unknown Bus";
            String busNumber = "N/A";
            String source = "";
            String destination = "";
            String departureTime = "";
            String arrivalTime = "";
            String busType = "";

            if (busOpt.isPresent()) {
                Bus bus = busOpt.get();
                busName = bus.getName();
                busNumber = bus.getBusNumber();
                source = bus.getSource();
                destination = bus.getDestination();
                departureTime = bus.getDepartureTime();
                arrivalTime = bus.getArrivalTime();
                busType = bus.getType();
            }

            Map<String, Object> map = new HashMap<>();
            map.put("id", booking.getId());
            map.put("busId", booking.getBusId());
            map.put("passengerName", booking.getPassengerName());
            map.put("passengerEmail", booking.getPassengerEmail());
            map.put("seatNumbers", booking.getSeatNumbers());
            map.put("bookingDate", booking.getBookingDate());
            map.put("status", booking.getStatus());
            map.put("totalAmount", booking.getTotalAmount());
            map.put("createdAt", booking.getCreatedAt());
            map.put("bus_name", busName);
            map.put("bus_number", busNumber);
            map.put("source", source);
            map.put("destination", destination);
            map.put("departure_time", departureTime);
            map.put("arrival_time", arrivalTime);
            map.put("bus_type", busType);

            responseList.add(map);
        }

        return ResponseEntity.ok(responseList);
    }

    // 5. Cancel Booking
    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<?> cancelBooking(@PathVariable Long id) {
        Optional<Booking> bookingOpt = bookingRepository.findById(id);
        if (bookingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Booking not found."));
        }

        Booking booking = bookingOpt.get();
        booking.setStatus("cancelled");
        bookingRepository.save(booking);

        return ResponseEntity.ok(Map.of("message", "Booking successfully cancelled."));
    }

    // 6. Admin: Add new bus route
    @PostMapping("/admin/buses")
    public ResponseEntity<?> addBus(@RequestBody Map<String, Object> payload) {
        String passcode = (String) payload.get("passcode");
        if (!"admin123".equals(passcode)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Unauthorized. Invalid admin passcode."));
        }

        try {
            String busNumber = payload.get("busNumber").toString();
            String name = payload.get("name").toString();
            String source = payload.get("source").toString();
            String destination = payload.get("destination").toString();
            String departureTime = payload.get("departureTime").toString();
            String arrivalTime = payload.get("arrivalTime").toString();
            double fare = Double.parseDouble(payload.get("fare").toString());
            int totalSeats = Integer.parseInt(payload.get("totalSeats").toString());
            String type = payload.get("type").toString();

            Bus bus = new Bus(busNumber, name, source, destination, departureTime, arrivalTime, fare, totalSeats, type);
            busRepository.save(bus);

            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "message", "Bus successfully added!",
                    "bus", bus
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload fields: " + e.getMessage()));
        }
    }

    // 7. Admin: Get all system bookings (for reports)
    @GetMapping("/admin/bookings")
    public ResponseEntity<?> getAllBookings(@RequestParam String passcode) {
        if (!"admin123".equals(passcode)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Unauthorized. Invalid admin passcode."));
        }

        List<Booking> bookings = bookingRepository.findAll();
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Booking booking : bookings) {
            Optional<Bus> busOpt = busRepository.findById(booking.getBusId());
            String busName = "Unknown Bus";
            String busNumber = "N/A";
            String source = "";
            String destination = "";
            String departureTime = "";

            if (busOpt.isPresent()) {
                Bus bus = busOpt.get();
                busName = bus.getName();
                busNumber = bus.getBusNumber();
                source = bus.getSource();
                destination = bus.getDestination();
                departureTime = bus.getDepartureTime();
            }

            Map<String, Object> map = new HashMap<>();
            map.put("id", booking.getId());
            map.put("passengerName", booking.getPassengerName());
            map.put("passengerEmail", booking.getPassengerEmail());
            map.put("seatNumbers", booking.getSeatNumbers());
            map.put("bookingDate", booking.getBookingDate());
            map.put("status", booking.getStatus());
            map.put("totalAmount", booking.getTotalAmount());
            map.put("bus_name", busName);
            map.put("bus_number", busNumber);
            map.put("source", source);
            map.put("destination", destination);
            map.put("departure_time", departureTime);

            responseList.add(map);
        }

        return ResponseEntity.ok(responseList);
    }
}
