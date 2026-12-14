import { AuthLayout } from '../components/AuthLayout';
import { RegisterForm } from '../components/RegisterForm';

export const Register = () => {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start splitting shared expenses fairly with zero manual math."
    >
      <RegisterForm />
    </AuthLayout>
  );
};
