import { useEffect, useState } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Dashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [allDoctors, setAllDoctors] = useState([]);

  // Doctor Shift Editor state
  const [schedule, setSchedule] = useState({
    shiftStart: '10:00',
    shiftEnd: '17:00',
    slotDuration: 30,
    consultationFee: 500,
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  });
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const loadData = async () => {
    try {
      const { data } = await API.get('/appointments/my');
      setAppointments(data);

      if (user.role === 'admin') {
        const res = await API.get('/doctors/all');
        setAllDoctors(res.data);
      } else if (user.role === 'doctor') {
        const docsRes = await API.get('/doctors');
        const myProfile = docsRes.data.find((d) => d.userId?._id === user._id);
        if (myProfile) {
          setSchedule({
            shiftStart: myProfile.shiftStart,
            shiftEnd: myProfile.shiftEnd,
            slotDuration: myProfile.slotDuration,
            consultationFee: myProfile.consultationFee,
            workingDays: myProfile.workingDays,
          });
        }
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load dashboard data',
      });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDayToggle = (day) => {
    setSchedule((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day],
    }));
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    if (schedule.workingDays.length === 0) {
      return setStatusMsg({ type: 'error', text: 'Select at least one working day.' });
    }
    if (schedule.shiftStart >= schedule.shiftEnd) {
      return setStatusMsg({ type: 'error', text: 'Shift end time must be after start time.' });
    }

    try {
      const { data } = await API.put('/doctors/profile', {
        ...schedule,
        consultationFee: Number(schedule.consultationFee),
        slotDuration: Number(schedule.slotDuration),
      });
      setStatusMsg({ type: 'success', text: data.message || 'Schedule updated successfully!' });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update schedule',
      });
    }
  };

  const updateStatus = async (id, status) => {
    const notes = status === 'completed' ? prompt('Enter consultation notes (optional):') || '' : '';
    try {
      await API.patch(`/appointments/${id}/status`, { status, notes });
      setStatusMsg({ type: 'success', text: `Appointment marked as ${status}.` });
      loadData();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update status',
      });
    }
  };

  const deleteAppointment = async (id) => {
    if (!window.confirm('Remove this cancelled appointment from your history?')) return;
    try {
      await API.delete(`/appointments/${id}`);
      setStatusMsg({ type: 'success', text: 'Cancelled appointment deleted.' });
      loadData();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete appointment',
      });
    }
  };

  const toggleApproval = async (doctorId, currentStatus) => {
    try {
      await API.patch(`/doctors/${doctorId}/approve`, { isApproved: !currentStatus });
      setStatusMsg({ type: 'success', text: 'Doctor approval status updated.' });
      loadData();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Approval update failed',
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">
        Welcome, {user.name}{' '}
        <span className="text-sm font-normal text-gray-500 capitalize">({user.role})</span>
      </h1>

      {/* Global Confirmation / Validation Banner */}
      {statusMsg.text && (
        <div
          className={`p-3 rounded border text-sm ${
            statusMsg.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-700'
              : 'bg-green-50 border-green-300 text-green-800'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Doctor Shift & Fee Editor (Doctor Only) */}
      {user.role === 'doctor' && (
        <div className="bg-white p-6 rounded-lg shadow border">
          <h2 className="text-lg font-bold mb-4 text-gray-800">Manage Availability & Consultation Fee</h2>
          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shift Start</label>
                <input
                  type="time"
                  value={schedule.shiftStart}
                  onChange={(e) => setSchedule({ ...schedule, shiftStart: e.target.value })}
                  className="w-full border p-2 rounded"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shift End</label>
                <input
                  type="time"
                  value={schedule.shiftEnd}
                  onChange={(e) => setSchedule({ ...schedule, shiftEnd: e.target.value })}
                  className="w-full border p-2 rounded"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Consultation Fee (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={schedule.consultationFee}
                  onChange={(e) => setSchedule({ ...schedule, consultationFee: e.target.value })}
                  className="w-full border p-2 rounded"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Working Days</label>
              <div className="flex flex-wrap gap-3">
                {ALL_DAYS.map((day) => (
                  <label
                    key={day}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded border cursor-pointer text-sm ${
                      schedule.workingDays.includes(day)
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-medium'
                        : 'bg-gray-50 border-gray-300 text-gray-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={schedule.workingDays.includes(day)}
                      onChange={() => handleDayToggle(day)}
                      className="accent-blue-600"
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="bg-blue-600 text-white px-5 py-2 rounded font-medium hover:bg-blue-700"
            >
              Save Schedule
            </button>
          </form>
        </div>
      )}

      {/* Admin Panel: Doctor Approvals */}
      {user.role === 'admin' && (
        <div className="bg-white p-6 rounded-lg shadow border">
          <h2 className="text-lg font-bold mb-4">Manage Doctors</h2>
          <div className="space-y-3">
            {allDoctors.map((doc) => (
              <div key={doc._id} className="flex justify-between items-center border-b pb-3">
                <div>
                  <p className="font-semibold">
                    {doc.userId?.name} — {doc.specialization}
                  </p>
                  <p className="text-sm text-gray-500">
                    Fee: ₹{doc.consultationFee} | Exp: {doc.experienceYears} yrs
                  </p>
                </div>
                <button
                  onClick={() => toggleApproval(doc._id, doc.isApproved)}
                  className={`px-4 py-1.5 rounded text-white text-sm ${
                    doc.isApproved ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {doc.isApproved ? 'Suspend' : 'Approve Doctor'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Appointments List (All Roles) */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-lg font-bold mb-4">
          {user.role === 'admin' ? 'All Clinic Appointments' : 'My Appointments'}
        </h2>
        {appointments.length === 0 ? (
          <p className="text-gray-500">No appointments found.</p>
        ) : (
          <div className="space-y-4">
            {appointments.map((appt) => (
              <div
                key={appt._id}
                className="flex flex-col sm:flex-row justify-between sm:items-center border p-4 rounded gap-3"
              >
                <div>
                  <p className="font-semibold">
                    {user.role === 'patient'
                      ? `${appt.doctorId?.userId?.name} (${appt.doctorId?.specialization})`
                      : `Patient: ${appt.patientId?.name} (${appt.patientId?.phone || ''})`}
                  </p>
                  <p className="text-sm text-gray-600">
                    Date: <strong>{appt.date}</strong> at <strong>{appt.timeSlot}</strong>
                  </p>
                  {appt.notes && <p className="text-sm text-green-700 mt-1">Notes: {appt.notes}</p>}
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-semibold uppercase ${
                      appt.status === 'booked'
                        ? 'bg-blue-100 text-blue-800'
                        : appt.status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {appt.status}
                  </span>

                  {appt.status === 'booked' && user.role !== 'admin' && (
                    <>
                      {user.role === 'doctor' && (
                        <button
                          onClick={() => updateStatus(appt._id, 'completed')}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                          Complete
                        </button>
                      )}
                      <button
                        onClick={() => updateStatus(appt._id, 'cancelled')}
                        className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {appt.status === 'cancelled' && user.role === 'patient' && (
                    <button
                      onClick={() => deleteAppointment(appt._id)}
                      className="bg-gray-700 text-white px-3 py-1 rounded text-sm hover:bg-gray-800"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}