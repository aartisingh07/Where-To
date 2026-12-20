import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaGoogle, FaGithub } from 'react-icons/fa';
import { User, Mail, Lock, Check, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { toast } from 'react-toastify';
import Logo from '../components/layout/Logo';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [verifying, setVerifying] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const otpInputs = useRef([]);

  const handleSendCode = async (e) => {
    e.preventDefault();

    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      toast.error('Please fill in all registration fields');
      return;
    }

    const usernameRegex = /^[a-zA-Z0-9_](?:[a-zA-Z0-9_.]*[a-zA-Z0-9_])?$/;
    if (!usernameRegex.test(username.trim()) || username.includes('..')) {
      toast.error('Username can only contain alphanumeric characters, underscores, and single periods, and cannot start or end with a period');
      return;
    }

    if (!email.toLowerCase().endsWith('@gmail.com')) {
      toast.error('Only valid Google emails (@gmail.com) are allowed');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const data = await authService.sendOTP(email);
      toast.success(data.message || 'Verification code sent!');

      if (data.code) {
        setDevOtp(data.code);
        const digits = data.code.split('');
        const newOtp = [...otpCode];
        digits.forEach((d, i) => { newOtp[i] = d; });
        setOtpCode(newOtp);
      } else {
        setDevOtp('');
        setOtpCode(['', '', '', '', '', '']);
      }

      setShowOtpModal(true);
      setTimeout(() => otpInputs.current[0]?.focus(), 100);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send verification email');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const v = value.replace(/[^0-9]/g, '');
    if (!v && !otpCode[index]) return;

    const newOtp = [...otpCode];
    newOtp[index] = v.slice(-1);
    setOtpCode(newOtp);

    if (v && index < 5) otpInputs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (otpCode[index]) {
        const newOtp = [...otpCode];
        newOtp[index] = '';
        setOtpCode(newOtp);
      } else if (index > 0) {
        otpInputs.current[index - 1]?.focus();
      }
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    const newOtp = [...otpCode];
    pasted.split('').forEach((char, i) => { newOtp[i] = char; });
    setOtpCode(newOtp);
    otpInputs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerifyAndSignup = async (e) => {
    e.preventDefault();
    const fullCode = otpCode.join('');
    if (fullCode.length < 6) {
      toast.error('Please enter the 6-digit verification code');
      return;
    }

    setVerifying(true);
    try {
      await register({
        username: username.trim(),
        email: email.toLowerCase().trim(),
        password,
        code: fullCode,
      });
      toast.success('Account created! Welcome to Where To?');
      setShowOtpModal(false);
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed. Code might be invalid or expired.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      const data = await authService.sendOTP(email);
      toast.success(data.message || 'Verification code resent!');
      if (data.code) {
        setDevOtp(data.code);
        const digits = data.code.split('');
        const newOtp = [...otpCode];
        digits.forEach((d, i) => { newOtp[i] = d; });
        setOtpCode(newOtp);
      }
    } catch {
      toast.error('Failed to resend code');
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
          <p className="editorial-kicker mb-2">New Account</p>
          <h1 className="font-serif font-semibold text-3xl text-ink mb-2">Join your friends</h1>
          <p className="text-ink-secondary text-sm">Host rooms, vote on spots, and save your favorites.</p>
        </div>

        {/* Form Card */}
        <div className="editorial-card p-6 sm:p-8 space-y-6">
          <form onSubmit={handleSendCode} className="space-y-4">
            <div>
              <label htmlFor="reg-username" className="block editorial-kicker mb-1.5">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <User size={16} strokeWidth={1.5} />
                </div>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your.handle"
                  className="input-field !pl-10 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block editorial-kicker mb-1.5">
                Gmail Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <Mail size={16} strokeWidth={1.5} />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="input-field !pl-10 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block editorial-kicker mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <Lock size={16} strokeWidth={1.5} />
                </div>
                <input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="input-field !pl-10 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block editorial-kicker mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <Lock size={16} strokeWidth={1.5} />
                </div>
                <input
                  id="reg-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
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
                  Send Verification Code
                  <Send size={15} strokeWidth={1.5} />
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center justify-center my-5">
            <div className="absolute w-full border-t border-hairline" />
            <span className="relative px-3 bg-surface editorial-kicker">
              or sign up with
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
              Already have an account?{' '}
              <Link to="/login" className="text-terracotta font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Crafted 6-Digit OTP Modal */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
          <div className="editorial-card w-full max-w-sm p-6 sm:p-8 animate-scale-in relative text-center">
            <button
              onClick={() => setShowOtpModal(false)}
              className="absolute top-4 right-4 text-ink-muted hover:text-ink transition-colors cursor-pointer p-1"
              aria-label="Close OTP dialog"
            >
              <X size={18} strokeWidth={1.5} />
            </button>

            <div className="w-11 h-11 rounded-[6px] bg-terracotta-soft border border-terracotta-border text-terracotta flex items-center justify-center mx-auto mb-4">
              <Mail size={20} strokeWidth={1.5} />
            </div>
            <p className="editorial-kicker mb-1">Verification</p>
            <h3 className="font-serif font-semibold text-ink text-xl">Check your inbox</h3>
            <p className="text-ink-secondary text-xs mt-1.5 mb-6 leading-relaxed">
              Enter the 6-digit code sent to <br />
              <span className="text-ink font-semibold">{email}</span>
            </p>

            {devOtp && (
              <p className="text-[11px] font-mono text-olive bg-olive-soft border border-olive-border px-3 py-1.5 rounded-[4px] mb-4">
                Dev code: {devOtp}
              </p>
            )}

            <form onSubmit={handleVerifyAndSignup} className="space-y-6">
              <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                {otpCode.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpInputs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`OTP digit ${i + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    className={`w-10 h-13 sm:w-11 sm:h-14 rounded-[6px] text-center text-xl font-serif font-semibold
                      bg-surface-alt border text-ink outline-none transition-colors ${
                        digit
                          ? 'border-terracotta bg-surface text-terracotta'
                          : 'border-hairline-strong focus:border-terracotta focus:bg-surface'
                      }`}
                  />
                ))}
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="submit"
                  disabled={verifying}
                  className="btn-primary w-full py-2.5 text-sm flex items-center justify-center gap-2"
                >
                  {verifying ? (
                    <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check size={15} strokeWidth={1.75} />
                      Verify &amp; Create Account
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="w-full text-center text-xs text-ink-muted hover:text-terracotta transition-colors py-1 cursor-pointer font-medium"
                >
                  Didn&apos;t get it? Resend code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
