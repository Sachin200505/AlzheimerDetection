import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const login = async (credentials) => {
    const response = await api.post('/login', credentials);
    return response.data;
};

export const predict = async (data) => {
    const response = await api.post('/predict', data);
    return response.data;
};

export const getDashboardStats = async () => {
    const response = await api.get('/dashboard-stats');
    return response.data;
};

export const getPatients = async (search = '', page = 1, limit = 10) => {
    const response = await api.get(`/patients?search=${search}&page=${page}&limit=${limit}`);
    return response.data;
};

export const getPatientDetail = async (id) => {
    const response = await api.get(`/patient/${id}`);
    return response.data;
};

export const getBiomarkerMetadata = async () => {
    const response = await api.get('/biomarker-metadata');
    return response.data;
};

export const deletePatient = async (id) => {
    const response = await api.delete(`/patients/${id}`);
    return response.data;
};

export const exportCSV = () => {
    window.location.href = `${API_BASE_URL}/export-csv`;
};

export const updateProfile = async (data) => {
    const response = await api.post('/profile/update', data);
    return response.data;
};

export default api;
