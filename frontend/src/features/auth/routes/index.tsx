import { Navigate, Route, Routes } from 'react-router-dom';
import { UserLogin } from './UserLogin';
import { Register } from './Register';

export const AuthRoutes = () => {
  return (
    <Routes>
      <Route path="login" element={<UserLogin />} />
      <Route path="register" element={<Register />} />
      <Route path="*" element={<Navigate to="/auth/login" replace />} />
    </Routes>
  );
};
