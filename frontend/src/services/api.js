import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Helper to safely retrieve auth token
export const getAuthToken = () => {
    const directToken = localStorage.getItem('token');
    if (directToken) return directToken;
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        return user?.token || null;
    } catch (_) {
        return null;
    }
};

// Interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = getAuthToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Interceptor to handle common errors (like 401 Unauthorized)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            // We can't use navigate here, but the app state will change when user is null
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;
