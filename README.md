# MediCare Clinic — MERN Stack Appointment & Slot Management System

Full-stack clinic appointment scheduling application built with **MongoDB, Express.js, React (Vite + Tailwind CSS), and Node.js** for the Wipro Training Capstone Project.

## Features
- **Role-Based Access Control (RBAC):** Separate workflows for **Patients**, **Doctors**, and **Admins** secured with JWT and `bcryptjs`.
- **Dynamic Slot Generation:** Calculates available 30-minute consultation slots on demand based on each doctor's working days and shift timings.
- **Double-Booking Prevention:** Enforces a MongoDB partial unique compound index on `{ doctorId, date, timeSlot }` for active bookings.
- **Doctor & Admin Consoles:** Doctors can customize shift hours, working days, and consultation fees (`PUT`), and mark visits complete with notes; Admins approve or suspend doctor registrations.

## Project Structure
```text
clinic-booking-mern/
├── backend/    # Express REST API, Mongoose models, JWT auth middleware
└── frontend/   # React + Vite + Tailwind CSS client