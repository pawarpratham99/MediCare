const express = require('express');
const router = express.Router();
const {
  getApprovedDoctors,
  getAllDoctorsAdmin,
  toggleDoctorApproval,
  updateDoctorSchedule,
  getAvailableSlots,
} = require('../controllers/doctorController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', getApprovedDoctors);
router.get('/all', protect, authorizeRoles('admin'), getAllDoctorsAdmin);
router.patch('/:id/approve', protect, authorizeRoles('admin'), toggleDoctorApproval);
router.put('/profile', protect, authorizeRoles('doctor'), updateDoctorSchedule);
router.get('/:id/slots', getAvailableSlots);

module.exports = router;