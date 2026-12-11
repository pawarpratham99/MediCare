const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  getMyAppointments,
  updateAppointmentStatus,
  deleteAppointment,
} = require('../controllers/appointmentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/', protect, authorizeRoles('patient'), bookAppointment);
router.get('/my', protect, getMyAppointments);
router.patch('/:id/status', protect, authorizeRoles('patient', 'doctor'), updateAppointmentStatus);
router.delete('/:id', protect, authorizeRoles('patient'), deleteAppointment);
module.exports = router;