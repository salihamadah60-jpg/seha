import axios from 'axios';
import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { fetchLeaves, updateLeave, deleteLeave, addAdmin } from '../api';
import styles from './AdminDashboard.module.css';
import moment from 'moment-hijri';
import 'moment/locale/en-gb';
import 'moment/locale/ar';

const getToken = () => localStorage.getItem('token');

moment.locale('en-gb');

const convertToHijri = (gregorianDate) => {
  try {
    if (!gregorianDate) return '';
    const date = moment(gregorianDate, 'YYYY-MM-DD');
    return date.format('iYYYY-iMM-iDD');
  } catch (error) {
    console.error('Error converting to Hijri date:', error);
    return '';
  }
};

const AdminDashboard = ({ token, leaves, setLeaves, loading, errorMessage,  }) => {
  const [formData, setFormData] = useState({
    idNumber: '',
    servicecode: '',
    leaveDuration: '',
    startDate: '',
    endDate: '',
    issueDate: '',
    name: {
      arabic: '',
      english: ''
    },
    nationality: {
      arabic: '',
      english: ''
    },
    workPlace: '',
    doctorName: {
      arabic: '',
      english: ''
    },
    jobTitle: {
      arabic: '',
      english: ''
    },
    hospital: {
      arabic: '',
      english: ''
    },
    phoneNumber: '',
  });

  const [newServiceCode, setNewServiceCode] = useState('');
  const [adminFormData, setAdminFormData] = useState({
    idNumber: '',
    password: ''
  });
  const [fetchIdNumber, setFetchIdNumber] = useState('');
  const [editingLeave, setEditingLeave] = useState(null);
  const [editingValue, setEditingValue] = useState({});
  const [sendSMS, setSendSMS] = useState(false);
  const [downloadLink, setDownloadLink] = useState('');

  // Hospital autocomplete state
  const [hospitalSuggestions, setHospitalSuggestions] = useState([]);
  const [hospitalQuery, setHospitalQuery] = useState('');
  const [activeHospitalField, setActiveHospitalField] = useState(null); // 'hospital.arabic' | 'hospital.english' | null
  const [selectedHospitalImage, setSelectedHospitalImage] = useState(null);

  const handleAdminInputChange = (e) => {
    const { name, value } = e.target;
    setAdminFormData((prevFormData) => ({
      ...prevFormData,
      [name]: value,
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === "startDate" || name === "endDate") {
      const date = moment(value, 'YYYY-MM-DD').locale('en-gb').format('YYYY-MM-DD');
      const hijriDate = convertToHijri(date);
      setFormData((prevFormData) => ({
        ...prevFormData,
        [name]: date,
        [`${name}Hijri`]: hijriDate
      }));
    } else if (name.includes('.')) {
      const [parentKey, childKey] = name.split('.');
      // Track when typing into hospital fields to trigger suggestions
      if (parentKey === 'hospital') {
        setActiveHospitalField(name);
        setHospitalQuery(value);
      }
      setFormData((prevFormData) => ({
        ...prevFormData,
        [parentKey]: {
          ...prevFormData[parentKey],
          [childKey]: value
        }
      }));
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleEditChange = (e) => {
    setEditingValue({ ...editingValue, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const leaveDuration = Math.ceil((new Date(formData.endDate) - new Date(formData.startDate)) / (1000 * 60 * 60 * 24)) + 1;
    if (isNaN(leaveDuration)) {
      alert("حساب مدة الإجازة غير صحيح، تأكد من إدخال التواريخ بشكل صحيح.");
      return;
    }

    const updatedFormData = { ...formData, leaveDuration };

    // Pass the selected hospital image path (if any) to backend
    if (selectedHospitalImage) {
      updatedFormData.selectedHospitalImage = selectedHospitalImage; // e.g., "/images/KingFahd.png"
    }

    try {
      const response = await fetch('/api/add-leave-and-generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`,
        },
        body: JSON.stringify(updatedFormData),
      });

      if (response.ok) {
        const blob = await response.blob(); // استلام ملف PDF كـ Blob
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('download', 'SickLeave.pdf'); // اسم الملف
        document.body.appendChild(link);
        link.click();
        link.remove();

        setDownloadLink(url); // تعيين قيمة downloadLink

        setLeaves(prevLeaves => [...prevLeaves, {
          servicecode: updatedFormData.servicecode,
        }]);

        setNewServiceCode(updatedFormData.servicecode);
        resetForm();

        alert(`تم رفع الإجازة وإنشاء الـ PDF بنجاح! رمز الخدمة: ${updatedFormData.servicecode}`);
      } else {
        console.error('Failed to create PDF file:', response.statusText);
        alert('حدث خطأ أثناء إنشاء ملف الـ PDF.');
      }
    } catch (error) {
      console.error('Error occurred while creating PDF link:', error);
      alert('حدث خطأ أثناء إضافة الإجازة.');
    }
  };

  const handleDownload = async () => {
    if (downloadLink) {
      try {
        const response = await axios.get(downloadLink, {
          responseType: 'blob',
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${newServiceCode}_new.pdf`); // تغيير الاسم هنا
        document.body.appendChild(link);
        link.click();
        link.remove();
      } catch (error) {
        alert('حدث خطأ أثناء تحميل الملف.');
        console.error('Error:', error);
      }
    } else {
      alert('لا يوجد رابط تحميل متاح.');
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    try {
      await addAdmin(adminFormData);
      alert("تم إضافة المشرف الجديد بنجاح!");
      resetAdminForm();
    } catch (error) {
      console.error('Error adding admin:', error);
      alert("فشل في إضافة المشرف الجديد");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteLeave(id);
      setLeaves(prevLeaves => prevLeaves.filter(leave => leave._id !== id));
    } catch (error) {
      console.error('فشل في حذف الإجازة', error);
    }
  };

  const handleUpdate = async (id) => {
    try {
      await updateLeave(id, editingValue);
      setLeaves(prevLeaves =>
        prevLeaves.map(leave => (leave._id === id ? { ...leave, ...editingValue } : leave))
      );
      setEditingLeave(null);
      alert("تم تحديث الإجازة بنجاح!");
    } catch (error) {
      console.error('فشل في تحديث الإجازة', error);
    }
  };

  const startEditing = (leave) => {
    setEditingLeave(leave._id);
    setEditingValue(leave);
  };

  const cancelEditing = () => {
    setEditingLeave(null);
    setEditingValue({});
  };

  useEffect(() => {
    const loadLeaves = async () => {
      try {
        const data = await fetchLeaves(fetchIdNumber, formData.servicecode);
        setFormData({
          idNumber: data.idNumber,
          servicecode: data.servicecode,
          leaveDuration: data.leaveDuration,
          startDate: data.startDate,
          endDate: data.endDate,
          issueDate: data.issueDate,
          name: data.name,
          nationality: data.nationality,
          workPlace: data.workPlace,
          doctorName: data.doctorName,
          jobTitle: data.jobTitle,
          hospital: data.hospital,
          phoneNumber: data.phoneNumber,
        });
      } catch (error) {
        console.error('Error fetching leaves:', error);
      }
    };

    if (fetchIdNumber && formData.servicecode) {
      loadLeaves();
    }
  }, [fetchIdNumber, formData.servicecode]);

  // Debounced fetch of hospital suggestions when typing in either hospital field
  useEffect(() => {
    const q = hospitalQuery?.trim();
    const timer = setTimeout(async () => {
      try {
        const url = q ? `/api/hospitals?q=${encodeURIComponent(q)}` : '/api/hospitals';
        const res = await axios.get(url, { headers: { 'Cache-Control': 'no-cache' } });
        setHospitalSuggestions(res.data || []);
      } catch (err) {
        console.error('Error fetching hospitals:', err);
        setHospitalSuggestions([]);
      }
    }, q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [hospitalQuery]);

  const loadLeavesCallback = useCallback(async () => {
    try {
      const data = await fetchLeaves(fetchIdNumber, formData.servicecode);
      setLeaves(data);
    } catch (error) {
      console.error('Error fetching leaves:', error);
    }
  }, [fetchIdNumber, formData.servicecode, setLeaves]);

  const resetForm = () => {
    setFormData({
      idNumber: '',
      servicecode: '',
      leaveDuration: '',
      startDate: '',
      endDate: '',
      issueDate: '',
      name: {
        arabic: '',
        english: ''
      },
      nationality: {
        arabic: '',
        english: ''
      },
      workPlace: '',
        doctorName: {
        arabic: '',
        english: ''
      },
      jobTitle: {
        arabic: '',
        english: ''
      },
      hospital: {
        arabic: '',
        english: ''
      },
      phoneNumber: '',
    });
    setSendSMS(false);
  };

  const resetAdminForm = () => {
    setAdminFormData({
      idNumber: '',
      password: ''
    });
  };

  const isAdmin = token && JSON.parse(atob(token.split('.')[1]))?.isAdmin;

  if (!isAdmin) {
    return <h2>لا تملك صلاحيات الوصول إلى هذه الصفحة.</h2>;
  }
  return (
    <div className={styles.adminDashboard}>
      {/* Navigation Buttons */}
      <div className={styles.buttonsContainer}>
        <button onClick={() => setNewServiceCode('addLeave')}>إضافة إجازة</button>
        <button onClick={() => setNewServiceCode('manageLeaves')}>إدارة الإجازات</button>
        <button onClick={() => setNewServiceCode('addAdmin')}>إضافة مُشرِف</button>
      </div>

      {/* Add Leave Form */}
      {newServiceCode === 'addLeave' && (
        <form onSubmit={handleSubmit} className={styles.leaveForm}>
          <div className={styles.formGroup}>
            <label htmlFor="idNumber">رقم الهوية أو الإقامة</label>
            <input
              type="text"
              id="idNumber"
              name="idNumber"
              value={formData.idNumber}
              onChange={handleInputChange}
              placeholder="رقم الهوية أو الإقامة"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="issueDate">تاريخ إصدار تقرير الإجازة</label>
            <input
              type="date"
              id="issueDate"
              name="issueDate"
              value={formData.issueDate}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="startDate">تبدأ من</label>
            <input
              type="date"
              id="startDate"
              name="startDate"
              value={formData.startDate}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="endDate">وحتى</label>
            <input
              type="date"
              id="endDate"
              name="endDate"
              value={formData.endDate}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="servicecode">رمز الخدمة</label>
            <input
              type="text"
              id="servicecode"
              name="servicecode"
              value={formData.servicecode}
              onChange={handleInputChange}
              placeholder="رمز الخدمة"
              required
            />
          </div>

          {/* Name Fields */}
          <div className={styles.formGroup}>
            <label htmlFor="name.arabic">الاسم (عربي)</label>
            <input
              type="text"
              id="name.arabic"
              name="name.arabic"
              value={formData.name.arabic}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="name.english">الاسم (إنجليزي)</label>
            <input
              type="text"
              id="name.english"
              name="name.english"
              value={formData.name.english}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Nationality Fields */}
          <div className={styles.formGroup}>
            <label htmlFor="nationality.arabic">الجنسية (عربي)</label>
            <input
              type="text"
              id="nationality.arabic"
              name="nationality.arabic"
              value={formData.nationality.arabic}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="nationality.english">الجنسية (إنجليزي)</label>
            <input
              type="text"
              id="nationality.english"
              name="nationality.english"
              value={formData.nationality.english}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Doctor Information */}
          <div className={styles.formGroup}>
            <label htmlFor="doctorName.arabic">اسم الطبيب المعالج (عربي)</label>
            <input
              type="text"
              id="doctorName.arabic"
              name="doctorName.arabic"
              value={formData.doctorName.arabic}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="doctorName.english">اسم الطبيب المعالج (إنجليزي)</label>
            <input
              type="text"
              id="doctorName.english"
              name="doctorName.english"
              value={formData.doctorName.english}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Work Information */}
          <div className={styles.formGroup}>
            <label htmlFor="workPlace">جهة العمل</label>
            <input
              type="text"
              id="workPlace"
              name="workPlace"
              value={formData.workPlace}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="jobTitle.arabic">المسمى الوظيفي (عربي)</label>
            <input
              type="text"
              id="jobTitle.arabic"
              name="jobTitle.arabic"
              value={formData.jobTitle.arabic}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="jobTitle.english">المسمى الوظيفي (إنجليزي)</label>
            <input
              type="text"
              id="jobTitle.english"
              name="jobTitle.english"
              value={formData.jobTitle.english}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Hospital Information */}
          <div className={styles.formGroup} style={{ position: 'relative' }}>
            <label htmlFor="hospital.arabic">اسم المستشفى (عربي)</label>
            <input
              type="text"
              id="hospital.arabic"
              name="hospital.arabic"
              value={formData.hospital.arabic}
              onChange={handleInputChange}
              onFocus={() => setActiveHospitalField('hospital.arabic')}
              required
            />
            {activeHospitalField === 'hospital.arabic' && (
              <ul style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                border: '1px solid #ddd',
                borderRadius: '4px',
                background: 'white',
                listStyle: 'none',
                padding: 0,
                margin: '5px 0 0',
                maxHeight: '50vh',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch', // smooth mobile scrolling
                overscrollBehavior: 'contain',
                zIndex: 1000
              }}>
                {hospitalSuggestions.length === 0 ? (
                  <li style={{ padding: '10px', color: '#888' }}>لا توجد اقتراحات</li>
                ) : (
                  hospitalSuggestions.map((hospital, index) => (
                    <li
                      key={`ar-${index}`}
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          hospital: {
                            arabic: hospital.arabic || hospital.english || '',
                            english: hospital.english || hospital.arabic || ''
                          }
                        }));
                        setSelectedHospitalImage(hospital.path);
                        setHospitalSuggestions([]);
                        setActiveHospitalField(null);
                      }}
                      style={{
                        padding: '10px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        borderBottom: '1px solid #eee'
                      }}
                    >
                      <img
                        src={hospital.path}
                        alt={hospital.arabic || hospital.english || 'hospital'}
                        style={{
                          width: '40px',
                          height: '40px',
                          objectFit: 'contain',
                          flexShrink: 0
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{hospital.arabic || ''}</span>
                        <span style={{ fontSize: '12px', color: '#666' }}>{hospital.english || ''}</span>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>

          <div className={styles.formGroup} style={{ position: 'relative' }}>
            <label htmlFor="hospital.english">اسم المستشفى (إنجليزي)</label>
            <input
              type="text"
              id="hospital.english"
              name="hospital.english"
              value={formData.hospital.english}
              onChange={handleInputChange}
              onFocus={() => setActiveHospitalField('hospital.english')}
              required
            />
            {activeHospitalField === 'hospital.english' && (
              <ul style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                border: '1px solid #ddd',
                borderRadius: '4px',
                background: 'white',
                listStyle: 'none',
                padding: 0,
                margin: '5px 0 0',
                maxHeight: '50vh',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                overscrollBehavior: 'contain',
                zIndex: 1000
              }}>
                {hospitalSuggestions.length === 0 ? (
                  <li style={{ padding: '10px', color: '#888' }}>No suggestions</li>
                ) : (
                  hospitalSuggestions.map((hospital, index) => (
                    <li
                      key={`en-${index}`}
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          hospital: {
                            arabic: hospital.arabic || hospital.english || '',
                            english: hospital.english || hospital.arabic || ''
                          }
                        }));
                        setSelectedHospitalImage(hospital.path);
                        setHospitalSuggestions([]);
                        setActiveHospitalField(null);
                      }}
                      style={{
                        padding: '10px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        borderBottom: '1px solid #eee'
                      }}
                    >
                      <img
                        src={hospital.path}
                        alt={hospital.arabic || hospital.english || 'hospital'}
                        style={{
                          width: '40px',
                          height: '40px',
                          objectFit: 'contain',
                          flexShrink: 0
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{hospital.english || ''}</span>
                        <span style={{ fontSize: '12px', color: '#666' }}>{hospital.arabic || ''}</span>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>

          {/* Selected hospital logo preview */}
          {selectedHospitalImage && (
            <div className={styles.formGroup}>
              <label>شعار المستشفى المختار</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={selectedHospitalImage}
                  alt="Hospital Logo Preview"
                  style={{ width: '80px', height: '80px', objectFit: 'contain', border: '1px solid #ddd', borderRadius: '6px' }}
                />
                <button type="button" onClick={() => setSelectedHospitalImage(null)}>
                  إزالة الشعار
                </button>
              </div>
            </div>
          )}

          {/* Contact Information */}
          <div className={styles.formGroup}>
            <label htmlFor="phoneNumber">رقم الهاتف</label>
            <input
              type="text"
              id="phoneNumber"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* SMS Option */}
          <div className={styles.formGroup}>
            <label>هل تريد إرسال رسالة لهذا المستخدم؟</label>
            <div className={styles.radioGroup}>
              <div className={styles.radioOption}>
                <input
                  type="radio"
                  id="sendSMSTrue"
                  name="sendSMS"
                  value={true}
                  checked={sendSMS === true}
                  onChange={() => setSendSMS(true)}
                />
                <label htmlFor="sendSMSTrue">نعم</label>
              </div>
              <div className={styles.radioOption}>
                <input
                  type="radio"
                  id="sendSMSFalse"
                  name="sendSMS"
                  value={false}
                  checked={sendSMS === false}
                  onChange={() => setSendSMS(false)}
                />
                <label htmlFor="sendSMSFalse">لا</label>
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading}>
            إضافة الإجازة
          </button>
        </form>
      )}

      {/* Manage Leaves Section */}
      {newServiceCode === 'manageLeaves' && (
        <div className={styles.manageLeavesSection}>
          <div className={styles.searchControls}>
            <input
              type="text"
              placeholder="أدخل رقم الهوية"
              onChange={(e) => setFetchIdNumber(e.target.value)}
            />
            <input
              type="text"
              placeholder="أدخل رمز الخدمة"
              onChange={(e) => setFormData({ ...formData, servicecode: e.target.value })}
            />
            <button onClick={loadLeavesCallback}>جلب الإجازات</button>
          </div>

          <ul>
            {leaves.map(leave => (
              <li key={leave._id}>
                {leave.name.arabic} - {new Date(leave.startDate).toLocaleDateString('en-GB')} إلى {new Date(leave.endDate).toLocaleDateString('en-GB')}
                {editingLeave === leave._id ? (
                  <div>
                    <input type="text" name="servicecode" value={editingValue.servicecode} onChange={handleEditChange} />
                    <input type="text" name="name.arabic" value={editingValue.name.arabic} onChange={handleEditChange} />
                    <input type="text" name="name.english" value={editingValue.name.english} onChange={handleEditChange} />
                    <input type="date" name="issueDate" value={editingValue.issueDate} onChange={handleEditChange} />
                    <input type="date" name="startDate" value={editingValue.startDate} onChange={handleEditChange} />
                    <input type="date" name="endDate" value={editingValue.endDate} onChange={handleEditChange} />
                    <input type="number" name="leaveDuration" value={editingValue.leaveDuration} onChange={handleEditChange} />
                    <input type="text" name="doctorName.arabic" value={editingValue.doctorName.arabic} onChange={handleEditChange} />
                    <input type="text" name="doctorName.english" value={editingValue.doctorName.english} onChange={handleEditChange} />
                    <input type="text" name="jobTitle.arabic" value={editingValue.jobTitle.arabic} onChange={handleEditChange} />
                    <input type="text" name="jobTitle.english" value={editingValue.jobTitle.english} onChange={handleEditChange} />
                    <input type="text" name="hospital.arabic" value={editingValue.hospital.arabic} onChange={handleEditChange} />
                    <input type="text" name="hospital.english" value={editingValue.hospital.english} onChange={handleEditChange} />
                    <input type="text" name="phoneNumber" value={editingValue.phoneNumber} onChange={handleEditChange} />
                    <input type="text" name="workPlace" value={editingValue.workPlace} onChange={handleEditChange} />
                    <button onClick={() => handleUpdate(leave._id)}>تحديث</button>
                    <button onClick={cancelEditing}>إلغاء</button>
                  </div>
                ) : (
                  <>
                    <button onClick={() => startEditing(leave)}>تعديل</button>
                    <button onClick={() => handleDelete(leave._id)}>حذف</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {newServiceCode === 'addAdmin' && (
        <form onSubmit={handleAdminSubmit}>
          <div>
            <label htmlFor="adminIdNumber">رقم الهوية</label>
            <input type="text" id="adminIdNumber" name="idNumber" value={adminFormData.idNumber} onChange={handleAdminInputChange} placeholder="رقم الهوية" required />
          </div>
          <div>
            <label htmlFor="adminPassword">كلمة المرور</label>
            <input type="password" id="adminPassword" name="password" value={adminFormData.password} onChange={handleAdminInputChange} placeholder="كلمة المرور" required />
          </div>
<button type="submit" disabled={loading}>إضافة مشرف</button>
        </form>
      )}
      {downloadLink && (
        <div>
          <button onClick={handleDownload}>تحميل الملف</button>
        </div>
      )}
      {newServiceCode && <p>تم إنشاء كود الخدمة بنجاح: {newServiceCode}</p>}
      {errorMessage && <p className="error">{errorMessage}</p>}
    </div>
  );
};

AdminDashboard.propTypes = {
  token: PropTypes.string.isRequired,
  leaves: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.shape({
        arabic: PropTypes.string.isRequired,
        english: PropTypes.string.isRequired
      }).isRequired,
      leaveDuration: PropTypes.number.isRequired,
      startDate: PropTypes.shape({
        gregorian: PropTypes.string.isRequired,
        hijri: PropTypes.string.isRequired
      }).isRequired,
      endDate: PropTypes.shape({
        gregorian: PropTypes.string.isRequired,
        hijri: PropTypes.string.isRequired
      }).isRequired,
      issueDate: PropTypes.string.isRequired,
      doctorName: PropTypes.shape({
        arabic: PropTypes.string.isRequired,
        english: PropTypes.string.isRequired
      }).isRequired,
      jobTitle: PropTypes.shape({
        arabic: PropTypes.string.isRequired,
        english: PropTypes.string.isRequired
      }).isRequired,
      hospital: PropTypes.shape({
        arabic: PropTypes.string.isRequired,
        english: PropTypes.string.isRequired
      }).isRequired,
      phoneNumber: PropTypes.string.isRequired,
      workPlace: PropTypes.string.isRequired,
    })
  ).isRequired,
  setLeaves: PropTypes.func.isRequired,
  loading: PropTypes.bool.isRequired,
  errorMessage: PropTypes.string,
  setErrorMessage: PropTypes.func.isRequired
};

export default AdminDashboard;