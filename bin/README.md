# VeloCity - Full-Stack Bus Reservation Portal 🚌

Welcome to **VeloCity**, a premium, fully-functional Bus Reservation System built using **Java (Spring Boot)**, **MySQL**, and a high-fidelity **Vanilla HTML/CSS/JavaScript** frontend with glassmorphism styling.

This project is structured specifically to be clean, self-contained, and easy to run for developers of all skill levels.

---

## 🛠️ Tech Stack & Features

- **Backend**: Java 17+, Spring Boot 3.2.4 (Spring Data JPA, Hibernate, Spring Web).
- **Database**: MySQL.
- **Frontend**: Vanilla HTML5, CSS3 (Glassmorphic dark design system, responsive grid layout, slide-in keyframe animations), and ES6+ JavaScript.
- **Key Features**:
  1. **Dynamic Search**: Instantly look up buses by source, destination, and date (with auto-suggest cities).
  2. **Interactive Seat Selector**: A visual grid representing seat layout, preventing overlapping selections and booking conflicts.
  3. **Simulated Payment Gate**: Realistic checkout form capturing passenger details.
  4. **My Bookings Dashboard**: Retrieve tickets using email, inspect active reservations, cancel bookings, or download tickets.
  5. **Admin Console**: Secured operator view to monitor active reservations, check real-time total revenue, and create new bus routes.
  6. **Auto Database Seeder**: Automatically initializes 17 standard bus routes on database startup if the table is empty!

---

## 📋 Prerequisites

Before running the application, make sure you have:
1. **Java JDK 17** or higher installed on your computer.
2. **Maven** installed (optional, you can also run using IDE plugins).
3. **MySQL Server** (e.g., via MySQL Installer, XAMPP, WampServer, or Docker) running locally on port `3306`.

---

## 🚀 Setup Instructions (Step-by-Step)

### Step 1: Start MySQL and Create the Database
1. Open your MySQL client (Command Line, phpMyAdmin, or MySQL Workbench).
2. Run the following command to create the database:
   ```sql
   CREATE DATABASE bus_reservation_db;
   ```
   *(Note: The Spring Boot app will also attempt to create this database automatically upon connection, but creating it manually is recommended to prevent permission errors.)*

### Step 2: Configure Database Credentials
Open the file [application.properties](src/main/resources/application.properties) and update your MySQL username and password if different from the default:
```properties
# Database Connection (MySQL)
spring.datasource.url=jdbc:mysql://localhost:3306/bus_reservation_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=your_mysql_password_here
```
*If you are using XAMPP or don't have a password set, leave the password field blank: `spring.datasource.password=`.*

### Step 3: Run the Application
You can run the application in two ways:

#### Option A: Run via Command Line (Recommended)
1. Open your command prompt (CMD or PowerShell) in Windows.
2. Navigate to this project folder:
   ```cmd
   cd "C:\Users\MITHUNANDHAN G G\.gemini\antigravity\scratch\bus_reservation_system"
   ```
3. Run the Spring Boot application using Maven:
   ```cmd
   mvn spring-boot:run
   ```
4. Wait until you see the message:
   ```text
   🚀 VeloCity Bus Reservation System is running!
   🔗 Open your browser at: http://localhost:8080/index.html
   ```

#### Option B: Run inside an IDE (Eclipse, IntelliJ IDEA, VS Code)
1. Open your IDE and choose **Import Project** or **Open Folder**.
2. Select the `bus_reservation_system` folder.
3. Import it as a **Maven Project**.
4. Locate the main file: `src/main/java/com/velocity/busreservation/BusReservationApplication.java`.
5. Right-click the file and select **Run As -> Java Application** or click the Play button.

---

## 🌐 Opening the App in your Browser

Once the server says it's running, open your web browser (Chrome, Edge, Firefox, etc.) and go to:
👉 **[http://localhost:8080/index.html](http://localhost:8080/index.html)**

---

## 💡 How to Test the Project Features

1. **Search**: Enter `Bangalore` in the **From** field and `Chennai` in the **To** field. Select a date (today or future) and hit **Find Available Buses**.
2. **Book Seats**: Click **Select Seats** on a bus card. Choose your preferred seats (max 6). Fill in your Name and Email, and click **Confirm & Pay**.
3. **Inspect Ticket**: The booking success modal will display a beautiful ticket with a scan QR code.
4. **My Bookings**: Click the "My Bookings" tab, type in the email you used for booking, and hit **Fetch Tickets**. You can view your ticket details or click **Cancel Ticket** to release the seats!
5. **Admin panel**: Navigate to the "Admin" tab. Type passcode `admin123` to authorize. Here you can add new routes, see total sales revenue, and list all active passenger tickets!
