const DoctorProfile = require('../models/DoctorProfile');
const Appointment = require('../models/Appointment');

// Helper: Convert "HH:mm" to total minutes from midnight
const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

// Helper: Convert total minutes back to "HH:mm"
const minutesToTime = (totalMins) => {
  const hrs = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mins = String(totalMins % 60).padStart(2, '0');
  return `${hrs}:${mins}`;
};

// @desc    Get all approved doctors (optional specialization filter)
// @route   GET /api/doctors
const getApprovedDoctors = async (req, res) => {
  try {
    const filter = { isApproved: true };
    if (req.query.specialization) {
      filter.specialization = { $regex: req.query.specialization, $options: 'i' };
    }

    const doctors = await DoctorProfile.find(filter).populate('userId', 'name email phone');
    res.status(200).json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch doctors', error: error.message });
  }
};

// @desc    Get all doctors including pending (Admin only)
// @route   GET /api/doctors/all
const getAllDoctorsAdmin = async (req, res) => {
  try {
    const doctors = await DoctorProfile.find().populate('userId', 'name email phone');
    res.status(200).json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch all doctors', error: error.message });
  }
};

// @desc    Approve or suspend a doctor (Admin only)
// @route   PATCH /api/doctors/:id/approve
const toggleDoctorApproval = async (req, res) => {
  try {
    const doctor = await DoctorProfile.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    doctor.isApproved = req.body.isApproved ?? !doctor.isApproved;
    await doctor.save();

    res.status(200).json({ message: 'Doctor approval status updated', doctor });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update approval status', error: error.message });
  }
};

// @desc    Update logged-in doctor's schedule & fees (Doctor only)
// @route   PUT /api/doctors/profile
const updateDoctorSchedule = async (req, res) => {
  try {
    const { workingDays, shiftStart, shiftEnd, slotDuration, consultationFee } = req.body;

    const doctor = await DoctorProfile.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    if (workingDays) doctor.workingDays = workingDays;
    if (shiftStart) doctor.shiftStart = shiftStart;
    if (shiftEnd) doctor.shiftEnd = shiftEnd;
    if (slotDuration) doctor.slotDuration = slotDuration;
    if (consultationFee != null) doctor.consultationFee = consultationFee;

    await doctor.save();
    res.status(200).json({ message: 'Schedule updated successfully', doctor });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update schedule', error: error.message });
  }
};

// @desc    Get available time slots for a doctor on a given date (YYYY-MM-DD)
// @route   GET /api/doctors/:id/slots?date=2026-12-15
const getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: 'Date query parameter (YYYY-MM-DD) is required' });
    }

    const doctor = await DoctorProfile.findById(req.params.id);
    if (!doctor || !doctor.isApproved) {
      return res.status(404).json({ message: 'Approved doctor not found' });
    }

    // Check if the requested date falls on one of the doctor's workingDays
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const requestedDay = dayNames[new Date(`${date}T00:00:00`).getDay()];

    if (!doctor.workingDays.includes(requestedDay)) {
      return res.status(200).json({ date, day: requestedDay, availableSlots: [] });
    }

    // Generate all possible slots for the shift
    const startMins = timeToMinutes(doctor.shiftStart);
    const endMins = timeToMinutes(doctor.shiftEnd);
    const allSlots = [];

    for (let current = startMins; current + doctor.slotDuration <= endMins; current += doctor.slotDuration) {
      allSlots.push(minutesToTime(current));
    }

    // Fetch already booked slots for that doctor & date
    const bookedAppointments = await Appointment.find({
      doctorId: doctor._id,
      date,
      status: 'booked',
    }).select('timeSlot');

    const bookedSet = new Set(bookedAppointments.map((appt) => appt.timeSlot));
    const availableSlots = allSlots.filter((slot) => !bookedSet.has(slot));

    res.status(200).json({ date, day: requestedDay, availableSlots });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate slots', error: error.message });
  }
};

module.exports = {
  getApprovedDoctors,
  getAllDoctorsAdmin,
  toggleDoctorApproval,
  updateDoctorSchedule,
  getAvailableSlots,
};