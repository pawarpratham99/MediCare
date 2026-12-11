const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');

// @desc    Book an appointment (Patient only)
// @route   POST /api/appointments
const bookAppointment = async (req, res) => {
  try {
    const { doctorId, date, timeSlot } = req.body;

    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({ message: 'doctorId, date, and timeSlot are required' });
    }

    const doctor = await DoctorProfile.findById(doctorId);
    if (!doctor || !doctor.isApproved) {
      return res.status(404).json({ message: 'Doctor not available for booking' });
    }

    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId,
      date,
      timeSlot,
    });

    res.status(201).json({ message: 'Appointment booked successfully', appointment });
  } catch (error) {
    // Catch MongoDB partial unique index violation (double booking)
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This time slot was just booked by another patient. Please pick another slot.',
      });
    }
    res.status(500).json({ message: 'Booking failed', error: error.message });
  }
};

// @desc    Delete a cancelled appointment
// @route   DELETE /api/appointments/:id
const deleteAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await appointment.deleteOne();
    res.status(200).json({ message: 'Appointment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Delete failed', error: error.message });
  }
};
// @desc    Get appointments for logged-in Patient or Doctor
// @route   GET /api/appointments/my
const getMyAppointments = async (req, res) => {
  try {
    let appointments;

    if (req.user.role === 'patient') {
      appointments = await Appointment.find({ patientId: req.user._id })
        .populate({
          path: 'doctorId',
          select: 'specialization consultationFee userId',
          populate: { path: 'userId', select: 'name phone' },
        })
        .sort({ date: 1, timeSlot: 1 });
    } else if (req.user.role === 'doctor') {
      const doctorProfile = await DoctorProfile.findOne({ userId: req.user._id });
      if (!doctorProfile) {
        return res.status(404).json({ message: 'Doctor profile not found' });
      }
      appointments = await Appointment.find({ doctorId: doctorProfile._id })
        .populate('patientId', 'name email phone')
        .sort({ date: 1, timeSlot: 1 });
    } else {
      // Admin sees all appointments
      appointments = await Appointment.find()
        .populate('patientId', 'name email')
        .populate({
          path: 'doctorId',
          select: 'specialization userId',
          populate: { path: 'userId', select: 'name' },
        })
        .sort({ date: -1, timeSlot: 1 });
    }

    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve appointments', error: error.message });
  }
};

// @desc    Update appointment status (Cancel by Patient/Doctor, Complete + notes by Doctor)
// @route   PATCH /api/appointments/:id/status
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (req.user.role === 'patient') {
      if (appointment.patientId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to modify this appointment' });
      }
      if (status !== 'cancelled') {
        return res.status(400).json({ message: 'Patients can only cancel appointments' });
      }
      appointment.status = 'cancelled';
    } else if (req.user.role === 'doctor') {
      const doctorProfile = await DoctorProfile.findOne({ userId: req.user._id });
      if (!doctorProfile || appointment.doctorId.toString() !== doctorProfile._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to modify this appointment' });
      }
      if (!['completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status update' });
      }
      appointment.status = status;
      if (notes) appointment.notes = notes;
    }

    await appointment.save();
    res.status(200).json({ message: `Appointment marked as ${appointment.status}`, appointment });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update appointment', error: error.message });
  }
};

module.exports = { bookAppointment, getMyAppointments, updateAppointmentStatus, deleteAppointment, };