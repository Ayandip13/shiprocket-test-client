import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../api/client';
import { setCredentials } from '../store/authSlice';
import { addToast } from '../store/uiSlice';

const registerSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Minimum 6 characters'),
  phone: z.string().regex(/^[6-9][0-9]{9}$/, 'Valid 10-digit Indian mobile number required'),
  role: z.enum(['buyer', 'seller']),
  shopName: z.string().optional(),
  shopDescription: z.string().optional(),
});

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'buyer' },
  });

  const role = watch('role');

  const onSubmit = async (values: RegisterForm) => {
    try {
      const res = await apiClient.post('/auth/register', values);
      const { token, user, seller } = res.data.data;
      dispatch(setCredentials({ token, user, seller }));
      dispatch(addToast({ type: 'success', message: 'Account created!' }));
      navigate(user.role === 'seller' ? '/seller' : '/');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-7">
        <h1 className="text-xl font-bold text-slate-900">Create your Bookmart account</h1>
        <p className="text-xs text-slate-500 mt-1 mb-6">Join as a book buyer or independent seller</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            <label className="cursor-pointer">
              <input type="radio" value="buyer" {...register('role')} className="sr-only peer" />
              <div className="text-center py-1.5 text-sm font-medium rounded-md peer-checked:bg-white peer-checked:text-indigo-600 peer-checked:shadow-sm text-slate-600">
                Buyer
              </div>
            </label>
            <label className="cursor-pointer">
              <input type="radio" value="seller" {...register('role')} className="sr-only peer" />
              <div className="text-center py-1.5 text-sm font-medium rounded-md peer-checked:bg-white peer-checked:text-indigo-600 peer-checked:shadow-sm text-slate-600">
                Seller
              </div>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              {...register('name')}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              {...register('email')}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mobile Number</label>
            <input
              {...register('phone')}
              placeholder="9830011223"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              {...register('password')}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>

          {role === 'seller' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bookstore / Shop Name</label>
                <input
                  {...register('shopName')}
                  placeholder="e.g., Shyambazar Book Stall"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Shop Description</label>
                <textarea
                  rows={2}
                  {...register('shopDescription')}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-lg"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

