import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Layers, ArrowRight, Eye, EyeOff, ShieldCheck, Zap, Smartphone, Server } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { ServerConfigModal } from '../components/ui/ServerConfigModal';
import toast from 'react-hot-toast';

interface LoginForm {
  email: string;
  password: string;
}

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    const wakeTimer = setTimeout(() => {
      toast('Waking up cloud server (first load may take ~40s)...', { icon: '⏳', duration: 6000 });
    }, 4000);
    try {
      await login(data.email, data.password);
      toast.success('Welcome back to TaskSphere');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      clearTimeout(wakeTimer);
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setValue('email', 'aarav@tasksphere.io');
    setValue('password', 'TaskSphere@123');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-12 text-white relative overflow-hidden">
        <div className="absolute -bottom-28 -right-28 h-96 w-96 rounded-full bg-teal-600/20 blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2.5 relative z-10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-slate-950 shadow">
            <Layers className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">TaskSphere</span>
        </div>

        <div className="max-w-md space-y-6 relative z-10">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Ship faster with real-time team clarity.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            A unified workspace for engineering, product, and mobile teams. Sync Kanban boards live across laptops and Android devices.
          </p>
          <div className="space-y-3 pt-2">
            {[
              { icon: Zap, text: 'Instant WebSocket Kanban sync across every device' },
              { icon: ShieldCheck, text: 'Workspace RBAC, JWT security & PostgreSQL persistence' },
              { icon: Smartphone, text: 'Responsive web dashboard + Capacitor Android ready' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-teal-300">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400 relative z-10">© 2026 TaskSphere · Production Collaboration Suite</p>
      </div>

      {/* Right Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="flex lg:hidden items-center gap-2 mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Layers className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">TaskSphere</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in to your workspace</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Enter your credentials to manage projects and live boards.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                className="input"
                placeholder="you@company.com"
                {...register('email', { required: 'Email is required' })}
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="••••••••"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-semibold text-slate-800 dark:text-slate-200">Local Demo Account</p>
              <p className="text-slate-500 font-mono text-[11px]">aarav@tasksphere.io</p>
            </div>
            <button type="button" onClick={fillDemo} className="btn-secondary text-xs py-1.5 px-3">
              Autofill
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            New to TaskSphere?{' '}
            <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400">
              Create an account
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
      </div>

      <ServerConfigModal open={serverOpen} onClose={() => setServerOpen(false)} />
    </div>
  );
};
