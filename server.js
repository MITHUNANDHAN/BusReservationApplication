require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// API Endpoints

// 1. Search Buses
app.get('/api/buses/search', async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    if (!source || !destination || !date) {
      return res.status(400).json({ error: 'Source, destination, and date are required.' });
    }
    const buses = await db.searchBuses(source, destination, date);
    res.json(buses);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
});

// 2. Get Booked Seats for a Bus
app.get('/api/buses/:id/seats', async (req, res) => {
  try {
    const busId = req.params.id;
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: 'Date is required.' });
    }
    const seats = await db.getBookedSeatsForBus(busId, date);
    res.json({ bookedSeats: seats });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
});

// 3. Create a Booking
app.post('/api/bookings', async (req, res) => {
  try {
    const { busId, passengerName, passengerEmail, seatNumbers, bookingDate, totalAmount } = req.body;
    
    if (!busId || !passengerName || !passengerEmail || !seatNumbers || !bookingDate || !totalAmount) {
      return res.status(400).json({ error: 'All fields (busId, passengerName, passengerEmail, seatNumbers, bookingDate, totalAmount) are required.' });
    }

    if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({ error: 'seatNumbers must be a non-empty array.' });
    }

    const bookingResult = await db.createBooking(
      busId,
      passengerName,
      passengerEmail,
      seatNumbers,
      bookingDate,
      totalAmount
    );

    res.status(201).json({
      message: 'Booking successful!',
      booking: bookingResult
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Get User Bookings by Email
app.get('/api/bookings/user/:email', async (req, res) => {
  try {
    const email = req.params.email;
    if (!email) {
      return res.status(400).json({ error: 'Email parameter is required.' });
    }
    const bookings = await db.getBookingsByEmail(email);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
});

// 5. Cancel a Booking
app.post('/api/bookings/:id/cancel', async (req, res) => {
  try {
    const bookingId = req.params.id;
    await db.cancelBooking(bookingId);
    res.json({ message: 'Booking successfully cancelled.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Admin: Add a Bus Route
app.post('/api/admin/buses', async (req, res) => {
  try {
    const { passcode, busNumber, name, source, destination, departureTime, arrivalTime, fare, totalSeats, type } = req.body;
    
    // Simple passcode check for demo purposes
    if (passcode !== 'admin123') {
      return res.status(403).json({ error: 'Unauthorized. Invalid admin passcode.' });
    }

    if (!busNumber || !name || !source || !destination || !departureTime || !arrivalTime || !fare || !totalSeats || !type) {
      return res.status(400).json({ error: 'All bus properties are required.' });
    }

    const newBus = await db.addBus(
      busNumber,
      name,
      source,
      destination,
      departureTime,
      arrivalTime,
      fare,
      totalSeats,
      type
    );

    res.status(201).json({
      message: 'Bus successfully added!',
      bus: newBus
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
});

// 7. Admin: Get All Bookings for reports
app.get('/api/admin/bookings', async (req, res) => {
  try {
    const passcode = req.query.passcode;
    
    if (passcode !== 'admin123') {
      return res.status(403).json({ error: 'Unauthorized. Invalid admin passcode.' });
    }

    const bookings = await db.getAllBookings();
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
});

// Fallback to serve index.html for undefined routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start listening
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 Bus Reservation Server started on port ${PORT}`);
  console.log(`🔗 Local Address: http://localhost:${PORT}`);
  console.log(`===============================================`);
});
