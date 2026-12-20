import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaGoogle, FaGithub } from 'react-icons/fa';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import Logo from '../components/layout/Logo';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Please enter both email/username and password');
      return;
    }

    setLoading(true);
    try {
      await login({ identifier: identifier.trim(), password });
      toast.success('Welcome back.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid username/email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 pt-20 pb-12 text-left">
      <div className="w-full max-w-md animate-slide-up">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-5">
            <Logo className="w-8 h-8" />
            <span className="font-serif font-semibold text-2xl text-ink">Where To?</span>
          </Link>
          <p className="editorial-kicker mb-2">Member Sign In</p>
          <h1 className="font-serif font-semibold text-3xl text-ink mb-2">Welcome back</h1>
          <p className="text-ink-secondary text-sm">Pick up right where your friends left off.</p>
        </div>

        {/* Form Card */}
        <div className="editorial-card p-6 sm:p-8 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-identifier" className="block editorial-kicker mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <Mail size={16} strokeWidth={1.5} />
                </div>
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="username or email"
                  className="input-field !pl-10 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block editorial-kicker mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <Lock size={16} strokeWidth={1.5} />
                </div>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field !pl-10 text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} strokeWidth={1.5} />
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center justify-center my-5">
            <div className="absolute w-full border-t border-hairline" />
            <span className="relative px-3 bg-surface editorial-kicker">
              or continue with
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <a
              href={`${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '')}/api/auth/google`}
              className="btn-secondary flex items-center justify-center gap-2 !py-2.5 text-xs font-semibold"
            >
              <FaGoogle className="text-terracotta" size={14} />
              Google
            </a>
            <a
              href={`${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '')}/api/auth/github`}
              className="btn-secondary flex items-center justify-center gap-2 !py-2.5 text-xs font-semibold"
            >
              <FaGithub className="text-ink" size={14} />
              GitHub
            </a>
          </div>

          <div className="pt-4 text-center border-t border-hairline">
            <p className="text-ink-secondary text-xs">
              New here?{' '}
              <Link to="/register" className="text-terracotta font-semibold hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
