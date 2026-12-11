import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'patient',
    specialization: '',
    experienceYears: '',
    consultationFee: '',
  });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form };
      if (form.role === 'doctor') {
        payload.experienceYears = Number(form.experienceYears);
        payload.consultationFee = Number(form.consultationFee);
      }
      await register(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 bg-white p-8 rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Create Account</h2>
      {error && <p className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-3">
        <select name="role" value={form.role} onChange={handleChange} className="w-full border p-2.5 rounded bg-gray-50">
          <option value="patient">Register as Patient</option>
          <option value="doctor">Register as Doctor</option>
        </select>
        <input name="name" placeholder="Full Name" onChange={handleChange} className="w-full border p-2.5 rounded" required />
        <input name="email" type="email" placeholder="Email" onChange={handleChange} className="w-full border p-2.5 rounded" required />
        <input name="phone" placeholder="Phone Number" onChange={handleChange} className="w-full border p-2.5 rounded" required />
        <input name="password" type="password" placeholder="Password (min 6 chars)" onChange={handleChange} className="w-full border p-2.5 rounded" required />

        {form.role === 'doctor' && (
          <>
            <input name="specialization" placeholder="Specialization (e.g. Cardiology)" onChange={handleChange} className="w-full border p-2.5 rounded" required />
            <input name="experienceYears" type="number" placeholder="Years of Experience" onChange={handleChange} className="w-full border p-2.5 rounded" required />
            <input name="consultationFee" type="number" placeholder="Consultation Fee (₹)" onChange={handleChange} className="w-full border p-2.5 rounded" required />
          </>
        )}

        <button className="w-full bg-blue-600 text-white py-2.5 rounded font-semibold hover:bg-blue-700">
          Register
        </button>
      </form>
    </div>
  );
}