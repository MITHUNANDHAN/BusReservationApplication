-- Create Database if not exists
CREATE DATABASE IF NOT EXISTS bus_reservation_db;
USE bus_reservation_db;

-- Drop tables if they exist to start fresh
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS buses;

-- Create Buses table
CREATE TABLE buses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bus_number VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    source VARCHAR(50) NOT NULL,
    destination VARCHAR(50) NOT NULL,
    departure_time TIME NOT NULL,
    arrival_time TIME NOT NULL,
    fare DECIMAL(10, 2) NOT NULL,
    total_seats INT NOT NULL DEFAULT 40,
    type VARCHAR(50) NOT NULL DEFAULT 'AC Sleeper'
);

-- Create Bookings table
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bus_id INT NOT NULL,
    passenger_name VARCHAR(100) NOT NULL,
    passenger_email VARCHAR(100) NOT NULL,
    seat_numbers VARCHAR(100) NOT NULL, -- Comma-separated list of seats e.g., '12,13'
    booking_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'booked', -- 'booked', 'cancelled'
    total_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE
);

-- Insert Seed Data (Buses)
INSERT INTO buses (bus_number, name, source, destination, departure_time, arrival_time, fare, total_seats, type) VALUES
('KA-01-F-1234', 'GreenLine Travels', 'Bangalore', 'Chennai', '06:00:00', '12:30:00', 850.00, 40, 'AC Seater'),
('KA-01-F-5678', 'National Express', 'Bangalore', 'Chennai', '14:30:00', '21:00:00', 950.00, 40, 'Luxury AC Sleeper'),
('KA-01-F-9999', 'KRS Travels', 'Bangalore', 'Chennai', '22:00:00', '05:30:00', 1200.00, 36, 'Multi-Axle Scania AC Sleeper'),

('TN-07-AS-2233', 'GreenLine Travels', 'Chennai', 'Bangalore', '07:00:00', '13:30:00', 850.00, 40, 'AC Seater'),
('TN-07-AS-4455', 'National Express', 'Chennai', 'Bangalore', '21:30:00', '04:30:00', 1100.00, 36, 'Multi-Axle Volvo AC Sleeper'),

('MH-12-Q-9876', 'Neeta Travels', 'Mumbai', 'Pune', '08:00:00', '11:30:00', 450.00, 40, 'AC Seater'),
('MH-12-Q-5432', 'Purple Travels', 'Mumbai', 'Pune', '13:00:00', '16:30:00', 400.00, 40, 'Non-AC Seater'),
('MH-12-Q-1111', 'Shivneri Express', 'Mumbai', 'Pune', '18:30:00', '21:45:00', 600.00, 40, 'Volvo AC Seater'),

('MH-14-AA-7777', 'Neeta Travels', 'Pune', 'Mumbai', '06:30:00', '10:00:00', 450.00, 40, 'AC Seater'),
('MH-14-AA-8888', 'Shivneri Express', 'Pune', 'Mumbai', '17:00:00', '20:15:00', 600.00, 40, 'Volvo AC Seater'),

('DL-01-P-8888', 'Zingbus', 'Delhi', 'Jaipur', '05:30:00', '11:00:00', 700.00, 40, 'AC Seater'),
('DL-01-P-9999', 'IntrCity SmartBus', 'Delhi', 'Jaipur', '13:00:00', '19:00:00', 800.00, 40, 'Premium AC Sleeper'),
('DL-01-P-1122', 'Rathore Travels', 'Delhi', 'Jaipur', '23:30:00', '05:00:00', 950.00, 36, 'Volvo AC Sleeper'),

('RJ-14-PC-4444', 'Zingbus', 'Jaipur', 'Delhi', '09:00:00', '14:30:00', 700.00, 40, 'AC Seater'),
('RJ-14-PC-5555', 'IntrCity SmartBus', 'Jaipur', 'Delhi', '22:15:00', '03:45:00', 900.00, 36, 'Premium AC Sleeper'),

('KA-03-M-1122', 'SRS Travels', 'Bangalore', 'Hyderabad', '21:00:00', '06:30:00', 1300.00, 36, 'Volvo AC Sleeper'),
('AP-02-B-5566', 'Orange Tours', 'Hyderabad', 'Bangalore', '21:30:00', '07:00:00', 1400.00, 36, 'Volvo AC Sleeper');
