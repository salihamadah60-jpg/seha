import { useState, useEffect, useCallback } from 'react';
import { Route, Routes, Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from './components/Header.jsx';
import Login from './components/Login.jsx';
import DataDisplay from './components/DataDisplay.jsx';
import Footer from './components/Footer.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import './App.css';
import { fetchLeaves } from './api';

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [leaves, setLeaves] = useState([]);
  const [filteredLeaves, setFilteredLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [servicecode, setServicecode] = useState('');
  const navigate = useNavigate();

  const handleLoginSuccess = useCallback(async (token, idNumber, servicecode, role) => {
    if (role === 'admin') {
      setToken(token);
      localStorage.setItem('token', token);
      localStorage.setItem('role', role);
      navigate("/admin-dashboard");
    } else {
      try {
        const leavesData = await fetchLeaves(idNumber, servicecode);
        console.log('Fetched leaves:', leavesData);
        setLeaves(leavesData);
        setIdNumber(idNumber);
        setServicecode(servicecode);
        navigate("/data-display");
      } catch (error) {
        setErrorMessage('فشل في جلب بيانات الإجازات');
        console.error('Error fetching leaves:', error);
      }
    }
  }, [navigate]);

  const loadLeaves = useCallback(async (idNumber, servicecode) => {
    try {
      if (!idNumber || !servicecode) {
        throw new Error('رقم الهوية ورمز الخدمة مطلوبان');
      }
      setLoading(true);
      const data = await fetchLeaves(idNumber, servicecode);
      setLeaves(data);
      setLoading(false);
    } catch (error) {
      setErrorMessage(`Error fetching leaves: ${error.message}`);
      console.error(error.message);
      setLoading(false);
    }
  }, []);

  const isAdmin = token && JSON.parse(atob(token.split('.')[1])).isAdmin;

  useEffect(() => {
    const now = new Date();
    const newFilteredLeaves = leaves.filter(leave => {
      const leaveEndDate = new Date(leave.endDate);
      const leaveDuration = Math.ceil((leaveEndDate - new Date(leave.startDate)) / (1000 * 60 * 60 * 24));
      const expirationDate = new Date(leaveEndDate);
      expirationDate.setDate(expirationDate.getDate() + (leaveDuration === 1 ? 3 : leaveDuration === 2 ? 5 : leaveDuration + 3));
      return now <= expirationDate;
    });

    setFilteredLeaves(newFilteredLeaves);
  }, [leaves]);

  useEffect(() => {
    if (idNumber && servicecode) {
      loadLeaves(idNumber, servicecode);
    }
  }, [idNumber, servicecode, loadLeaves]);

  return (
    <div className="app-container">
      <Helmet>
        <title>منصة صحة - تسجيل الدخول</title>
      </Helmet>
      <Header />
      {errorMessage && (
        <div className="error">
          {errorMessage}
        </div>
      )}
      <div className="content">
        <Routes>
          <Route path="/" element={<Login onLoginSuccess={handleLoginSuccess} />} />
          <Route path="/auth/login" element={<Login onLoginSuccess={handleLoginSuccess} />} />
          <Route path="/data-display" element={<DataDisplay idNumber={idNumber} servicecode={servicecode} />} />
          <Route
            path="/admin-dashboard"
            element={
              isAdmin ? (
                <AdminDashboard
                  token={token}
                  leaves={filteredLeaves}
                  setLeaves={setLeaves}
                  loading={loading}
                  errorMessage={errorMessage}
                  setErrorMessage={setErrorMessage}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />
          <Route path="*" element={<div />} />
          <Route path="/تسجيل-الدخول" element={<Login onLoginSuccess={handleLoginSuccess} />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
};

export default App;