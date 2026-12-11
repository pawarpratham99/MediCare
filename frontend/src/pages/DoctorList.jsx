import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DoctorList() {
  const [doctors, setDoctors] = useState([]);
  const [specialization, setSpecialization] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [message, setMessage] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await API.get(`/doctors?specialization=${specialization}`);
      setDoctors(data);
    };
    fetchDoctors();
  }, [specialization]);

  const handleDateChange = async (doctorId, chosenDate) => {
    setSelectedDoctor(doctorId);
    setDate(chosenDate);
    setMessage('');
    if (!chosenDate) return;

    const { data } = await API.get(`/doctors/${doctorId}/slots?date=${chosenDate}`);
    setSlots(data.availableSlots);
  };

  const handleBook = async (doctorId, timeSlot) => {
    if (!user) return navigate('/login');
    if (user.role !== 'patient') {
      return setMessage('Only patients can book appointments.');
    }
    try {
      await API.post('/appointments', { doctorId, date, timeSlot });
      setMessage(`Booked ${timeSlot} on ${date} successfully!`);
      setSlots((prev) => prev.filter((s) => s !== timeSlot));
    } catch (err) {
      setMessage(err.response?.data?.message || 'Booking failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Available Specialists</h1>
        <input
          type="text"
          placeholder="Filter by specialization..."
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
          className="border p-2 rounded w-full sm:w-64"
        />
      </div>

      {message && (
        <div className="bg-blue-50 border border-blue-300 text-blue-800 p-3 rounded mb-6">
          {message}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {doctors.map((doc) => (
          <div key={doc._id} className="bg-white p-6 rounded-lg shadow border">
            <h2 className="text-xl font-bold text-gray-900">{doc.userId?.name}</h2>
            <p className="text-blue-600 font-medium">{doc.specialization}</p>
            <p className="text-sm text-gray-600 mt-1">
              {doc.experienceYears} yrs experience • Fee: ₹{doc.consultationFee}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Days: {doc.workingDays.join(', ')} ({doc.shiftStart} - {doc.shiftEnd})
            </p>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Date:</label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => handleDateChange(doc._id, e.target.value)}
                className="border p-2 rounded w-full"
              />
            </div>

            {selectedDoctor === doc._id && date && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-700 mb-2">Available Slots:</p>
                {slots.length === 0 ? (
                  <p className="text-sm text-gray-500">No slots available on this date.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => handleBook(doc._id, slot)}
                        className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}