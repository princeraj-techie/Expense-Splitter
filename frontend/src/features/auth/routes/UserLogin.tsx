import { AuthLayout } from '../components/AuthLayout';
import { LoginForm } from '../components/LoginForm';

export const UserLogin = () => {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your group members, expenses, and simplified settlements."
    >
      <LoginForm />
    </AuthLayout>
  );
};
