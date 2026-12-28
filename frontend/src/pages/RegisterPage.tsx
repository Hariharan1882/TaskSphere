import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Layers, ArrowRight, Server } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { ServerConfigModal } from '../components/ui/ServerConfigModal';
import toast from 'react-hot-toast';

interface RegisterForm {
  fullName: string;
  email: string;
  jobTitle: string;
  password: string;
}

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>();

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    const wakeTimer = setTimeout(() => {
      toast('Waking up cloud server (first load may take ~40s)...', { icon: '⏳', duration: 6000 });
    }, 4000);
    try {
      await registerUser(data.fullName, data.email, data.password, data.jobTitle);
      toast.success('Account created! Welcome to TaskSphere.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      clearTimeout(wakeTimer);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="w-full max-w-md card p-7 sm:p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Layers className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">TaskSphere</span>
        </div>

        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Start collaborating with your team in seconds.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input
              className="input"
              placeholder="e.g. Karthik Sharma"
              {...register('fullName', { required: 'Full name is required', minLength: { value: 2, message: 'At least 2 characters' } })}
            />
            {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="label">Work Email *</label>
            <input
              type="email"
              className="input"
              placeholder="karthik@company.com"
              {...register('email', { required: 'Email is required' })}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <label className="label">Role / Title</label>
            <input className="input" placeholder="e.g. Full-Stack Engineer" {...register('jobTitle')} />
          </div>

          <div>
            <label className="label">Password *</label>
            <input
              type="password"
              className="input"
              placeholder="Minimum 6 characters"
              {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'At least 6 characters' } })}
            />
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
          </div>

          <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400">
            Sign in
          </Link>
        </p>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setServerOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 transition"
          >
            <Server className="h-3.5 w-3.5" /> Configure Backend Server URL
          </button>
        </div>
      </div>

      <ServerConfigModal open={serverOpen} onClose={() => setServerOpen(false)} />
    </div>
  );
};
