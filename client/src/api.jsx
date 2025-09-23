import axios from 'axios';

// Replace with your actual API URLs
// استخدم المسارات النسبية عند النشر على السيرفر
const API_URL = '/api';
const AUTH_URL = '/auth';
// توكين المستخدم
const getToken = () => localStorage.getItem('token');

// إعداد الهيدرز للتوثيق
const getAuthHeaders = () => {
  const token = getToken();
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
};

// دالة تسجيل الدخول
// Login function
export const login = async (idNumber, servicecode) => {
  try {
    const response = await axios.post(`${AUTH_URL}/login`, { idNumber, servicecode });
    const { token } = response.data;
    localStorage.setItem('token', token);
    return response.data; // إعادة التوكن والدور
  } catch (error) {
    throw new Error(`فشل في تسجيل الدخول: ${error.response ? error.response.data.message : error.message}`);
  }
};

// دالة جلب الإجازات للمستخدم
// Fetch leaves for user
export const fetchLeaves = async (idNumber, servicecode) => {
  const headers = getAuthHeaders();
  console.log('Fetching leaves with:', { idNumber, servicecode });
  try {
    const response = await axios.get(`${API_URL}/user-leaves`, { headers: headers, params: { idNumber, servicecode } });
    
    console.log('Received leaves:', response.data);
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 400) {
      throw new Error('رقم الهوية ورمز الخدمة مطلوبان');
    } else if (error.response && error.response.status === 404) {
      throw new Error('لم يتم العثور على إجازات للمستخدم');
    } else {
      throw new Error(`فشل في تحميل الإجازات: ${error.response ? error.response.data.message : error.message}`);
    }
  }
};

// دالة إضافة الإجازة
// Add leave function
export const addLeave = async (leave) => {
  const headers = getAuthHeaders();
  try {
    const response = await axios.post(`${API_URL}/leaves`, leave, {
      headers: headers
    });
    return response.data;
  } catch (error) {
    throw new Error(`فشل في إضافة الإجازة: ${error.response ? error.response.data.message : error.message}`);
  }
};

// دالة تحديث الإجازة
// Update leave function
export const updateLeave = async (id, leave) => {
  const headers = getAuthHeaders();
  try {
    const response = await axios.put(`${API_URL}/leaves/${id}`, leave, {
      headers: headers
    });
    return response.data;
  } catch (error) {
    throw new Error(`فشل في تحديث الإجازة: ${error.response ? error.response.data.message : error.message}`);
  }
};

// دالة حذف الإجازة
// Delete leave function
export const deleteLeave = async (id) => {
  const headers = getAuthHeaders();
  try {
    const response = await axios.delete(`${API_URL}/leaves/${id}`, {
      headers: headers
    });
    return response.data;
  } catch (error) {
    throw new Error(`فشل في حذف الإجازة: ${error.response ? error.response.data.message : error.message}`);
  }
};

// دالة إضافة مشرف
// Add admin function
export const addAdmin = async (adminData) => {
  const headers = getAuthHeaders();
  try {
    const response = await axios.post(`${AUTH_URL}/add-admin`, adminData, {
      headers: headers
    });
    return response.data;
  } catch (error) {
    throw new Error(`فشل في إضافة المشرف: ${error.response ? error.response.data.message : error.message}`);
  }
};

// دالة التحقق من وجود المستخدم
// Ensure user exists function
export const ensureUserExists = async (idNumber, servicecode) => {
  const headers = getAuthHeaders();
  try {
    await axios.get(`${API_URL}/users/${idNumber}`, { headers: headers });
  } catch (error) {
    if (error.response && error.response.status === 404) {
      await axios.post(`${API_URL}/users`, { idNumber, servicecode, isAdmin: false }, { headers: headers });
    } else {
      throw new Error(`فشل في التحقق من وجود المستخدم: ${error.response ? error.response.data.message : error.message}`);
    }
  }
};