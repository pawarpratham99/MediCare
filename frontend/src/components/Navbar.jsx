import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-blue-700 text-white px-6 py-4 flex justify-between items-center shadow">
      <Link to="/" className="text-xl font-bold tracking-wide">
        MediCare Clinic
      </Link>
      <div className="flex items-center gap-5">
        <Link to="/" className="hover:underline">Find Doctors</Link>
        {user ? (
          <>
            <Link to="/dashboard" className="hover:underline">
              Dashboard ({user.role})
            </Link>
            <button
              onClick={handleLogout}
              className="bg-white text-blue-700 px-3 py-1 rounded font-medium hover:bg-blue-50"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:underline">Login</Link>
            <Link
              to="/register"
              className="bg-white text-blue-700 px-3 py-1 rounded font-medium hover:bg-blue-50"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}