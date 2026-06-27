// VeloCity Bus Reservation System Frontend Controller

// API Endpoints Base URL (Runs on same host)
const API_BASE = '/api';

// Supported Cities for Route Auto-suggest
const CITIES = [
  'Bangalore', 'Chennai', 'Hyderabad', 'Mumbai', 'Pune', 'Delhi', 'Jaipur'
];

// App State
const state = {
  activeView: 'home',
  buses: [],
  selectedBus: null,
  selectedSeats: [],
  journeyDate: '',
  searchSource: '',
  searchDestination: '',
  adminPasscode: ''
};

// DOM Elements
const views = {
  home: document.getElementById('home-view'),
  results: document.getElementById('results-view'),
  booking: document.getElementById('booking-view'),
  dashboard: document.getElementById('dashboard-view'),
  admin: document.getElementById('admin-view')
};

// Run on page load
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();
  
  // Set default date picker limit (today and forward)
  const dateInput = document.getElementById('search-date');
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
  dateInput.value = today;

  // Set up Event Listeners
  initNavigation();
  initAutocomplete();
  initSearchForm();
  initBookingFlow();
  initDashboard();
  initAdminConsole();
  initTicketModal();
});

// 1. Navigation & View Routing Routing
function initNavigation() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = link.getAttribute('data-view');
      switchView(targetView);
    });
  });

  document.getElementById('nav-logo').addEventListener('click', () => {
    switchView('home');
  });

  // Handle back buttons
  document.querySelectorAll('.btn-back').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      switchView(target);
    });
  });
}

function switchView(viewName) {
  // Update nav active states
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('data-view') === viewName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Update view visibility
  Object.keys(views).forEach(key => {
    if (key === viewName) {
      views[key].classList.add('active');
    } else {
      views[key].classList.remove('active');
    }
  });

  state.activeView = viewName;
  
  // Trigger specific views refresh
  if (viewName === 'admin' && state.adminPasscode === 'admin123') {
    loadAdminData();
  }
}

// 2. Autocomplete Suggestions for Search
function initAutocomplete() {
  setupAutocompleteInput('search-source', 'source-autocomplete');
  setupAutocompleteInput('search-destination', 'dest-autocomplete');

  // Swap Locations button
  document.getElementById('btn-swap-routes').addEventListener('click', () => {
    const srcInput = document.getElementById('search-source');
    const destInput = document.getElementById('search-destination');
    const temp = srcInput.value;
    srcInput.value = destInput.value;
    destInput.value = temp;
  });
}

function setupAutocompleteInput(inputId, suggestionId) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(suggestionId);

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    list.innerHTML = '';
    
    if (!query) {
      list.style.display = 'none';
      return;
    }

    const matches = CITIES.filter(city => city.toLowerCase().includes(query));
    if (matches.length === 0) {
      list.style.display = 'none';
      return;
    }

    matches.forEach(city => {
      const item = document.createElement('div');
      item.className = 'autocomplete-item';
      item.textContent = city;
      item.addEventListener('click', () => {
        input.value = city;
        list.style.display = 'none';
      });
      list.appendChild(item);
    });
    list.style.display = 'block';
  });

  // Close suggestions if clicked outside
  document.addEventListener('click', (e) => {
    if (e.target !== input && e.target !== list) {
      list.style.display = 'none';
    }
  });
}

// 3. Search Form Submission
function initSearchForm() {
  const form = document.getElementById('search-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const source = document.getElementById('search-source').value.trim();
    const destination = document.getElementById('search-destination').value.trim();
    const date = document.getElementById('search-date').value;

    if (source.toLowerCase() === destination.toLowerCase()) {
      alert('Source and destination cities cannot be the same!');
      return;
    }

    state.searchSource = source;
    state.searchDestination = destination;
    state.journeyDate = date;

    // Show loading skeleton / update UI titles
    document.getElementById('summary-route').textContent = `${source} to ${destination}`;
    document.getElementById('summary-date').textContent = `Journey Date: ${formatDateDisplay(date)}`;
    
    await fetchBuses(source, destination, date);
  });
}

async function fetchBuses(source, destination, date) {
  try {
    const response = await fetch(`${API_BASE}/buses/search?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}&date=${date}`);
    if (!response.ok) throw new Error('Search failed');
    
    const buses = await response.json();
    state.buses = buses;
    
    renderBusResults();
    switchView('results');
  } catch (err) {
    console.error(err);
    alert('Failed to search buses. Please make sure the Java server is running and MySQL connected.');
  }
}

function renderBusResults() {
  const container = document.getElementById('buses-list');
  const noBuses = document.getElementById('no-buses-found');
  container.innerHTML = '';
  
  if (state.buses.length === 0) {
    noBuses.style.display = 'block';
    container.style.display = 'none';
    return;
  }

  noBuses.style.display = 'none';
  container.style.display = 'flex';

  state.buses.forEach(bus => {
    const card = document.createElement('div');
    card.className = 'glass-card bus-card';
    
    // Parse departure/arrival times into clean values
    const depTimeClean = bus.departure_time.substring(0, 5);
    const arrTimeClean = bus.arrival_time.substring(0, 5);
    
    // Calculate simulated duration
    const duration = calculateDuration(bus.departure_time, bus.arrival_time);

    card.innerHTML = `
      <div class="bus-info">
        <span class="bus-badge">${bus.type}</span>
        <h3 class="bus-title">${bus.name}</h3>
        <span class="bus-number-txt">${bus.bus_number}</span>
      </div>
      <div class="bus-time-block">
        <span class="time-val">${depTimeClean}</span>
        <span class="station-label">${bus.source}</span>
      </div>
      <div class="bus-duration">
        <span class="duration-txt">${duration}</span>
        <div class="duration-line"></div>
      </div>
      <div class="bus-time-block">
        <span class="time-val">${arrTimeClean}</span>
        <span class="station-label">${bus.destination}</span>
      </div>
      <div class="bus-fare-block">
        <span class="fare-val">₹${bus.fare.toFixed(2)}</span>
        <span class="fare-label">per seat</span>
      </div>
      <div class="bus-action-block">
        <span class="seats-left ${bus.available_seats <= 10 ? 'low' : 'ok'}">
          ${bus.available_seats} seats left
        </span>
        <button class="btn-primary btn-select-seats" data-bus-id="${bus.id}">
          Select Seats
        </button>
      </div>
    `;

    // Seat selection click handler
    card.querySelector('.btn-select-seats').addEventListener('click', () => {
      selectBusForBooking(bus);
    });

    container.appendChild(card);
  });
}

// 4. Seat Selection and Booking Flow
async function selectBusForBooking(bus) {
  state.selectedBus = bus;
  state.selectedSeats = [];
  
  document.getElementById('booking-bus-name').textContent = bus.name;
  document.getElementById('booking-bus-details').textContent = `${bus.type} • Departs: ${bus.departure_time.substring(0, 5)} • ₹${bus.fare.toFixed(2)} / seat`;
  
  // Reset payment buttons and counts
  updateCheckoutDetails();
  
  try {
    // Fetch occupied seats for this bus and date
    const response = await fetch(`${API_BASE}/buses/${bus.id}/seats?date=${state.journeyDate}`);
    if (!response.ok) throw new Error('Failed to load seats');
    
    const data = await response.json();
    const occupiedSeats = data.bookedSeats || [];
    
    renderSeatGrid(bus.total_seats, occupiedSeats);
    switchView('booking');
  } catch (err) {
    console.error(err);
    alert('Could not fetch seat layout. Please try again.');
  }
}

function renderSeatGrid(totalSeats, occupiedSeats) {
  const grid = document.getElementById('bus-seat-grid');
  grid.innerHTML = '';

  // Render seats in a standard 4-wide bus layout (Left Left Aisle Right Right)
  // 10 rows for 40 seats
  const rows = Math.ceil(totalSeats / 4);
  
  for (let r = 0; r < rows; r++) {
    for (let col = 1; col <= 5; col++) {
      if (col === 3) {
        // Aisle column spacer
        const aisle = document.createElement('div');
        aisle.className = 'seat-aisle';
        grid.appendChild(aisle);
      } else {
        // Determine exact seat index mapping (4 seats per row)
        const colOffset = col < 3 ? col : col - 1;
        const seatNum = r * 4 + colOffset;

        if (seatNum <= totalSeats) {
          const seat = document.createElement('div');
          seat.className = 'seat-item';
          seat.textContent = seatNum;
          
          if (occupiedSeats.includes(seatNum)) {
            seat.classList.add('occupied');
            seat.setAttribute('title', 'Seat Occupied');
          } else {
            seat.addEventListener('click', () => toggleSeatSelection(seat, seatNum));
          }
          grid.appendChild(seat);
        }
      }
    }
  }
}

function toggleSeatSelection(seatElement, seatNum) {
  if (state.selectedSeats.includes(seatNum)) {
    // Deselect seat
    state.selectedSeats = state.selectedSeats.filter(s => s !== seatNum);
    seatElement.classList.remove('selected');
  } else {
    // Select seat (check 6 seat limit)
    if (state.selectedSeats.length >= 6) {
      alert('You can select a maximum of 6 seats per booking.');
      return;
    }
    state.selectedSeats.push(seatNum);
    seatElement.classList.add('selected');
  }

  updateCheckoutDetails();
}

function updateCheckoutDetails() {
  const seatsList = document.getElementById('checkout-seats-list');
  const seatCount = document.getElementById('checkout-seat-count');
  const baseFare = document.getElementById('checkout-base-fare');
  const totalAmt = document.getElementById('checkout-total-amount');
  const submitBtn = document.getElementById('btn-submit-booking');

  if (state.selectedSeats.length === 0) {
    seatsList.textContent = 'None';
    seatCount.textContent = '0 / 6 Max';
    baseFare.textContent = `₹0.00`;
    totalAmt.textContent = `₹0.00`;
    submitBtn.disabled = true;
  } else {
    // Sort selected seats numerically
    const sortedSeats = [...state.selectedSeats].sort((a, b) => a - b);
    const busFare = state.selectedBus.fare;
    const total = busFare * sortedSeats.length;

    seatsList.textContent = sortedSeats.join(', ');
    seatCount.textContent = `${sortedSeats.length} / 6 Max`;
    baseFare.textContent = `₹${busFare.toFixed(2)}`;
    totalAmt.textContent = `₹${total.toFixed(2)}`;
    submitBtn.disabled = false;
  }
}

function initBookingFlow() {
  const form = document.getElementById('booking-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (state.selectedSeats.length === 0) {
      alert('Please select at least one seat to proceed.');
      return;
    }

    const passengerName = document.getElementById('passenger-name').value.trim();
    const passengerEmail = document.getElementById('passenger-email').value.trim();
    const totalAmount = state.selectedBus.fare * state.selectedSeats.length;

    const payload = {
      busId: state.selectedBus.id,
      passengerName: passengerName,
      passengerEmail: passengerEmail,
      seatNumbers: state.selectedSeats,
      bookingDate: state.journeyDate,
      totalAmount: totalAmount
    };

    try {
      const response = await fetch(`${API_BASE}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Booking failed');
      }

      // Show Ticket Confirmation Modal
      showTicket(data.booking, state.selectedBus);
      form.reset();
      
      // Auto pre-populate user history search with this email
      document.getElementById('dashboard-email').value = passengerEmail;
      
    } catch (err) {
      console.error(err);
      alert(`Booking Failed: ${err.message}`);
    }
  });
}

// 5. User Ticket Dashboard
function initDashboard() {
  const form = document.getElementById('dashboard-search-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('dashboard-email').value.trim();
    await loadUserTickets(email);
  });
}

async function loadUserTickets(email) {
  const historyList = document.getElementById('bookings-history-list');
  historyList.innerHTML = '<div class="dashboard-placeholder"><p>Loading tickets...</p></div>';

  try {
    const response = await fetch(`${API_BASE}/bookings/user/${encodeURIComponent(email)}`);
    if (!response.ok) throw new Error('Could not fetch tickets');
    
    const bookings = await response.json();
    historyList.innerHTML = '';

    if (bookings.length === 0) {
      historyList.innerHTML = `
        <div class="dashboard-placeholder">
          <i data-lucide="frown" class="placeholder-icon"></i>
          <p>No active or past tickets found for <strong>${email}</strong>.</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }

    bookings.forEach(booking => {
      const card = document.createElement('div');
      const isCancelled = booking.status === 'cancelled';
      card.className = `glass-card ticket-history-card ${isCancelled ? 'cancelled' : ''}`;
      
      const createdDate = new Date(booking.createdAt).toLocaleString();

      card.innerHTML = `
        <div class="card-top-row">
          <div class="ticket-meta">
            <span class="t-id">TXN-${booking.id.toString().padStart(6, '0')}</span>
            <span class="t-date">Booked on: ${createdDate}</span>
          </div>
          <span class="ticket-status-badge ${booking.status}">
            ${booking.status.toUpperCase()}
          </span>
        </div>
        <div class="card-middle-row">
          <div class="route-desc">
            <span>Route</span>
            <strong>${booking.source} → ${booking.destination}</strong>
          </div>
          <div class="detail-block">
            <span>Travel Date</span>
            <strong>${formatDateDisplay(booking.bookingDate)}</strong>
          </div>
          <div class="detail-block">
            <span>Bus / Seats</span>
            <strong>${booking.bus_name} (${booking.bus_number}) • Seat(s): <span class="accent-color">${booking.seatNumbers}</span></strong>
          </div>
        </div>
        <div class="card-actions-row">
          <div class="detail-block" style="margin-right: auto; text-align: left;">
            <span>Total Paid</span>
            <strong style="color: var(--color-secondary); font-size: 1.1rem;">₹${booking.totalAmount.toFixed(2)}</strong>
          </div>
          ${!isCancelled ? `
            <button class="btn-cancel-ticket" data-booking-id="${booking.id}">Cancel Ticket</button>
            <button class="btn-view-ticket" data-booking-id="${booking.id}">View Ticket</button>
          ` : ''}
        </div>
      `;

      // Cancel button handler
      const cancelBtn = card.querySelector('.btn-cancel-ticket');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          confirmCancelTicket(booking.id, email);
        });
      }

      // View Ticket handler
      const viewBtn = card.querySelector('.btn-view-ticket');
      if (viewBtn) {
        viewBtn.addEventListener('click', () => {
          // Re-create temporary objects to feed into modal
          const dummyBus = {
            name: booking.bus_name,
            busNumber: booking.bus_number,
            source: booking.source,
            destination: booking.destination,
            departureTime: booking.departure_time,
            arrivalTime: booking.arrival_time,
            type: booking.bus_type
          };
          showTicket(booking, dummyBus);
        });
      }

      historyList.appendChild(card);
    });

  } catch (err) {
    console.error(err);
    historyList.innerHTML = `<div class="dashboard-placeholder"><p style="color: var(--seat-occupied)">Error loading tickets. Please try again.</p></div>`;
  }
}

async function confirmCancelTicket(bookingId, email) {
  if (!confirm('Are you sure you want to cancel this bus reservation? A full refund will be processed to the original payment source.')) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/bookings/${bookingId}/cancel`, {
      method: 'POST'
    });

    if (!response.ok) throw new Error('Cancellation failed');
    
    alert('Ticket cancelled successfully.');
    await loadUserTickets(email);
  } catch (err) {
    console.error(err);
    alert('Failed to cancel ticket. Please try again.');
  }
}

// 6. Admin Panel Operations
function initAdminConsole() {
  const gateForm = document.getElementById('admin-gate-form');
  const consoleArea = document.getElementById('admin-console');
  const gateArea = document.getElementById('admin-gate');

  gateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('admin-passcode').value;
    
    if (code === 'admin123') {
      state.adminPasscode = code;
      gateArea.style.display = 'none';
      consoleArea.style.display = 'block';
      loadAdminData();
    } else {
      alert('Access Denied. Incorrect passcode.');
    }
  });

  // Add Bus Form Submit
  const addBusForm = document.getElementById('admin-add-bus-form');
  addBusForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      passcode: state.adminPasscode,
      busNumber: document.getElementById('admin-bus-number').value.trim(),
      name: document.getElementById('admin-bus-name').value.trim(),
      source: document.getElementById('admin-source').value.trim(),
      destination: document.getElementById('admin-destination').value.trim(),
      departureTime: document.getElementById('admin-dep-time').value + ':00',
      arrivalTime: document.getElementById('admin-arr-time').value + ':00',
      fare: parseFloat(document.getElementById('admin-fare').value),
      totalSeats: parseInt(document.getElementById('admin-seats').value),
      type: document.getElementById('admin-bus-type').value
    };

    try {
      const response = await fetch(`${API_BASE}/admin/buses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to add bus');

      alert('New bus route added successfully!');
      addBusForm.reset();
      loadAdminData();
    } catch (err) {
      console.error(err);
      alert(`Error adding bus: ${err.message}`);
    }
  });
}

async function loadAdminData() {
  try {
    const response = await fetch(`${API_BASE}/admin/bookings?passcode=${state.adminPasscode}`);
    if (!response.ok) throw new Error('Failed to load dashboard data');

    const bookings = await response.json();
    renderAdminReport(bookings);
  } catch (err) {
    console.error(err);
  }
}

function renderAdminReport(bookings) {
  // Statistics calculations
  let activeBookingsCount = 0;
  let totalRevenue = 0;

  const tableBody = document.getElementById('admin-bookings-rows');
  tableBody.innerHTML = '';

  if (bookings.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No bookings in the system yet.</td></tr>';
    document.getElementById('stat-total-bookings').textContent = '0';
    document.getElementById('stat-total-revenue').textContent = '₹0.00';
    return;
  }

  bookings.forEach(booking => {
    if (booking.status === 'booked') {
      activeBookingsCount++;
      totalRevenue += booking.totalAmount;
    }

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <strong style="display:block;">${booking.passengerName}</strong>
        <span style="font-size:0.75rem; color:var(--text-muted);">${booking.passengerEmail}</span>
      </td>
      <td>
        <strong style="display:block;">${booking.source} → ${booking.destination}</strong>
        <span style="font-size:0.75rem; color:var(--text-muted);">${booking.bus_name} (${booking.bus_number})</span>
      </td>
      <td>${formatDateDisplay(booking.bookingDate)} <br> <span style="font-size:0.7rem; color:var(--text-muted);">Dep: ${booking.departure_time.substring(0, 5)}</span></td>
      <td><span class="accent-color" style="font-weight:700;">${booking.seatNumbers}</span></td>
      <td>₹${booking.totalAmount.toFixed(2)}</td>
      <td>
        <span class="ticket-status-badge ${booking.status}" style="font-size:0.7rem; padding:0.15rem 0.4rem;">
          ${booking.status.toUpperCase()}
        </span>
      </td>
    `;
    tableBody.appendChild(row);
  });

  document.getElementById('stat-total-bookings').textContent = activeBookingsCount;
  document.getElementById('stat-total-revenue').textContent = `₹${totalRevenue.toFixed(2)}`;
}

// 7. Success Ticket Modal Logic
function initTicketModal() {
  const modal = document.getElementById('ticket-modal');
  const closeBtn = document.getElementById('btn-close-ticket');
  const printBtn = document.getElementById('btn-print-ticket');

  closeBtn.addEventListener('click', () => {
    modal.classList.remove('active');
    // Navigate user to my bookings after a checkout
    if (state.activeView === 'booking') {
      switchView('dashboard');
      const emailInput = document.getElementById('dashboard-email');
      if (emailInput.value) {
        loadUserTickets(emailInput.value);
      }
    }
  });

  printBtn.addEventListener('click', () => {
    window.print();
  });
}

function showTicket(booking, bus) {
  const modal = document.getElementById('ticket-modal');
  
  // Fill text values
  document.getElementById('modal-ticket-id').textContent = `TXN-${booking.id.toString().padStart(6, '0')}`;
  document.getElementById('modal-dep-time').textContent = bus.departureTime ? bus.departureTime.substring(0, 5) : bus.departure_time.substring(0, 5);
  document.getElementById('modal-arr-time').textContent = bus.arrivalTime ? bus.arrivalTime.substring(0, 5) : bus.arrival_time.substring(0, 5);
  document.getElementById('modal-source').textContent = bus.source;
  document.getElementById('modal-destination').textContent = bus.destination;
  
  document.getElementById('modal-passenger-name').textContent = booking.passengerName;
  document.getElementById('modal-passenger-email').textContent = booking.passengerEmail;
  document.getElementById('modal-journey-date').textContent = formatDateDisplay(booking.bookingDate);
  document.getElementById('modal-bus-info').textContent = `${bus.name} (${bus.busNumber || bus.bus_number})`;
  document.getElementById('modal-seat-numbers').textContent = booking.seatNumbers;
  document.getElementById('modal-total-paid').textContent = `₹${booking.totalAmount.toFixed(2)}`;

  // Open modal
  modal.classList.add('active');
  lucide.createIcons();
}

// 8. Utility Functions
function formatDateDisplay(dateStr) {
  // Convert YYYY-MM-DD to DD Month YYYY
  try {
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    const dateObj = new Date(dateStr);
    return dateObj.toLocaleDateString('en-IN', options);
  } catch (e) {
    return dateStr;
  }
}

function calculateDuration(depStr, arrStr) {
  try {
    const depParts = depStr.split(':');
    const arrParts = arrStr.split(':');
    
    let depMin = parseInt(depParts[0], 10) * 60 + parseInt(depParts[1], 10);
    let arrMin = parseInt(arrParts[0], 10) * 60 + parseInt(arrParts[1], 10);
    
    let diff = arrMin - depMin;
    if (diff < 0) diff += 24 * 60; // Next day arrival
    
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  } catch (e) {
    return '6h';
  }
}
