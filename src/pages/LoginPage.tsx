import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { BookOpen, KeyRound } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { setCredentials } from '../store/authSlice';
import { addToast } from '../store/uiSlice';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: 'Buyer (Ananya - Naihati)', email: 'buyer.naihati@bookmart.example', pass: 'Buyer@1234', role: 'buyer' },
  { label: 'Seller 1 (College St, Kolkata)', email: 'seller.kolkata@bookmart.example', pass: 'Seller@1234', role: 'seller' },
  { label: 'Seller 2 (Krishnanagar, Nadia)', email: 'seller.nadia@bookmart.example', pass: 'Seller@1234', role: 'seller' },
  { label: 'Admin (Logistics Console)', email: 'admin@bookmart.example', pass: 'Admin@1234', role: 'admin' },
];

export function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      const res = await apiClient.post('/auth/login', values);
      const { token, user, seller } = res.data.data;
      dispatch(setCredentials({ token, user, seller }));
      dispatch(addToast({ type: 'success', message: `Welcome back, ${user.name}` }));

      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'seller') navigate('/seller');
      else navigate('/');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const quickLogin = (email: string, pass: string) => {
    setValue('email', email);
    setValue('password', pass);
    handleSubmit(onSubmit)();
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Sign in to Bookmart</h1>
            <p className="text-xs text-slate-500">Inventory-free multi-vendor book marketplace</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              {...register('email')}
              placeholder="you@bookmart.example"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium text-sm rounded-lg transition-colors"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wider mb-3">
            <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
            <span>Demo Accounts (One-Click Sign In)</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => quickLogin(acc.email, acc.pass)}
                className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-xs transition-colors flex items-center justify-between"
              >
                <span className="font-medium text-slate-800">{acc.label}</span>
                <span className="text-slate-500">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to Bookmart?{' '}
          <Link to="/register" className="text-indigo-600 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

