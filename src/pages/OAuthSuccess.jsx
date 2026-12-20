import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const OAuthSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const hasLogged = useRef(false);

  useEffect(() => {
    if (hasLogged.current) return;

    const token = searchParams.get('token');
    if (token) {
      hasLogged.current = true;
      const completeOAuth = async () => {
        try {
          await loginWithToken(token);
          toast.success('Successfully signed in.');
          navigate('/', { replace: true });
        } catch {
          toast.error('Authentication failed');
          navigate('/login', { replace: true });
        }
      };
      completeOAuth();
    } else {
      hasLogged.current = true;
      toast.error('Authentication failed');
      navigate('/login', { replace: true });
    }
  }, [searchParams, navigate, loginWithToken]);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-hairline-strong border-t-terracotta rounded-full animate-spin mx-auto mb-4" />
        <p className="text-ink-secondary text-sm">Finishing sign-in...</p>
      </div>
    </div>
  );
};

export default OAuthSuccess;
