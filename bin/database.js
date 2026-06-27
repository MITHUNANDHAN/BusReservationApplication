require('dotenv').config();
const mysql = require('mysql2/promise');

// Create MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'bus_reservation_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper function to run queries
async function query(sql, params) {
  try {
    const [results] = await pool.execute(sql, params);
    return results;
  } catch (err) {
    console.error('Database Error running SQL:', sql, err);
    throw err;
  }
}

// Check database connection and verify table structures
async function verifyConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Successfully connected to MySQL database.');
    
    // Check if tables exist, print warnings if not
    const [tables] = await connection.query('SHOW TABLES');
    const tableNames = tables.map(row => Object.values(row)[0]);
    
    if (!tableNames.includes('buses') || !tableNames.includes('bookings')) {
      console.warn('⚠️ Warning: Required tables "buses" or "bookings" do not exist.');
      console.warn('👉 Please run the "schema.sql" script inside your MySQL client to initialize the database:');
      console.warn('   mysql -u ' + (process.env.DB_USER || 'root') + ' -p' + (process.env.DB_PASSWORD ? ' ' : '') + ' < schema.sql');
    } else {
      console.log('Database tables verified.');
    }
    
    connection.release();
  } catch (err) {
    console.error('❌ Error: Could not connect to MySQL database.');
    console.error('   Please verify that your MySQL server is running and the credentials in ".env" are correct.');
    console.error('   Details:', err.message);
  }
}

// Call connection verify on startup
verifyConnection();

module.exports = {
  pool,
  query,
  
  // Search buses by route
  async searchBuses(source, destination, date) {
    // Find all buses for this route
    const buses = await query(
      `SELECT * FROM buses WHERE LOWER(source) = LOWER(?) AND LOWER(destination) = LOWER(?)`,
      [source, destination]
    );

    // For each bus, compute the number of available seats on that specific date
    const busesWithAvailability = await Promise.all(buses.map(async (bus) => {
      const bookedSeats = await this.getBookedSeatsForBus(bus.id, date);
      const availableCount = bus.total_seats - bookedSeats.length;
      return {
        ...bus,
        available_seats: availableCount
      };
    }));

    return busesWithAvailability;
  },

  // Get booked seat numbers for a bus on a specific date
  async getBookedSeatsForBus(busId, date) {
    const rows = await query(
      `SELECT seat_numbers FROM bookings 
       WHERE bus_id = ? AND booking_date = ? AND status = 'booked'`,
      [busId, date]
    );
    
    // Parse comma-separated seat lists
    const seats = [];
    rows.forEach(row => {
      if (row.seat_numbers) {
        row.seat_numbers.split(',').forEach(seat => {
          if (seat.trim()) {
            seats.push(parseInt(seat.trim(), 10));
          }
        });
      }
    });
    return seats;
  },

  // Create booking using transaction
  async createBooking(busId, passengerName, passengerEmail, seatNumbers, bookingDate, totalAmount) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Lock the bus row to check current availability
      const [busRows] = await connection.query(
        'SELECT total_seats, fare FROM buses WHERE id = ? FOR UPDATE',
        [busId]
      );

      if (busRows.length === 0) {
        throw new Error('Bus not found');
      }

      const bus = busRows[0];
      const seatList = seatNumbers.map(n => parseInt(n, 10));
      
      // 2. Fetch occupied seats for this bus and date
      const [bookingRows] = await connection.query(
        `SELECT seat_numbers FROM bookings 
         WHERE bus_id = ? AND booking_date = ? AND status = 'booked' FOR UPDATE`,
        [busId, bookingDate]
      );

      const alreadyBooked = [];
      bookingRows.forEach(row => {
        if (row.seat_numbers) {
          row.seat_numbers.split(',').forEach(seat => {
            if (seat.trim()) {
              alreadyBooked.push(parseInt(seat.trim(), 10));
            }
          });
        }
      });

      // Check if any requested seats are already taken
      const doubleBooked = seatList.filter(seat => alreadyBooked.includes(seat));
      if (doubleBooked.length > 0) {
        throw new Error(`Seats ${doubleBooked.join(', ')} are already booked for this date.`);
      }

      // Check if requested seats exceed total seats
      const invalidSeats = seatList.filter(seat => seat < 1 || seat > bus.total_seats);
      if (invalidSeats.length > 0) {
        throw new Error(`Invalid seat number(s): ${invalidSeats.join(', ')}. Bus only has ${bus.total_seats} seats.`);
      }

      // 3. Create the booking entry
      const seatNumbersStr = seatList.join(',');
      const [insertResult] = await connection.query(
        `INSERT INTO bookings (bus_id, passenger_name, passenger_email, seat_numbers, booking_date, status, total_amount) 
         VALUES (?, ?, ?, ?, ?, 'booked', ?)`,
        [busId, passengerName, passengerEmail, seatNumbersStr, bookingDate, totalAmount]
      );

      await connection.commit();
      
      return {
        bookingId: insertResult.insertId,
        busId,
        passengerName,
        passengerEmail,
        seatNumbers: seatNumbersStr,
        bookingDate,
        totalAmount
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // Get user bookings by email
  async getBookingsByEmail(email) {
    return await query(
      `SELECT bk.*, b.name as bus_name, b.bus_number, b.source, b.destination, b.departure_time, b.arrival_time, b.type as bus_type
       FROM bookings bk
       JOIN buses b ON bk.bus_id = b.id
       WHERE bk.passenger_email = ?
       ORDER BY bk.booking_date DESC, bk.created_at DESC`,
      [email]
    );
  },

  // Cancel booking
  async cancelBooking(bookingId) {
    const result = await query(
      `UPDATE bookings SET status = 'cancelled' WHERE id = ?`,
      [bookingId]
    );
    if (result.affectedRows === 0) {
      throw new Error('Booking not found');
    }
    return true;
  },

  // Add new bus (Admin)
  async addBus(busNumber, name, source, destination, departureTime, arrivalTime, fare, totalSeats, type) {
    const result = await query(
      `INSERT INTO buses (bus_number, name, source, destination, departure_time, arrival_time, fare, total_seats, type) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [busNumber, name, source, destination, departureTime, arrivalTime, fare, totalSeats, type]
    );
    return {
      id: result.insertId,
      busNumber,
      name,
      source,
      destination,
      departureTime,
      arrivalTime,
      fare,
      totalSeats,
      type
    };
  },

  // Get all bookings (Admin dashboard)
  async getAllBookings() {
    return await query(
      `SELECT bk.*, b.name as bus_name, b.bus_number, b.source, b.destination, b.departure_time 
       FROM bookings bk
       JOIN buses b ON bk.bus_id = b.id
       ORDER BY bk.created_at DESC`
    );
  }
};
