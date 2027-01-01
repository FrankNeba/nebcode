'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { authService } from '@/services';
import Cookies from 'js-cookie';
import { useAuthStore, getOrCreateDeviceId } from '@/store/auth.store';

interface GoogleLoginButtonProps {
  onSuccess: (isNewUser: boolean) => void;
}

export default function GoogleLoginButton({ onSuccess }: GoogleLoginButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const { fetchUser } = useAuthStore();
  const [otpRequired, setOtpRequired] = useState(false);
  const [pendingCredential, setPendingCredential] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const completeLogin = async (data: any) => {
    const isSecure = typeof window !== 'undefined' ? window.location.protocol === 'https:' : process.env.NODE_ENV === 'production';
    const cookieOptions = {
      expires: 7,
      path: '/',
      secure: isSecure,
      sameSite: 'lax' as const,
    };

    Cookies.set('access_token', data.access, cookieOptions);
    Cookies.set('refresh_token', data.refresh, cookieOptions);

    await fetchUser();
    toast.success('Authenticated with Google!');
    onSuccessRef.current(Boolean(data.is_new_user));
  };

  useEffect(() => {
    if (!document.getElementById('google-gsi-script')) {
      const script = document.createElement('script');
      script.id = 'google-gsi-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }

    const handleCredentialResponse = async (response: any) => {
      try {
        const credential = response.credential;
        const device_id = getOrCreateDeviceId();
        const { data } = await authService.googleAuth({ token: credential, device_id: device_id || undefined });

        if (data?.otp_required) {
          setPendingCredential(credential);
          setOtpRequired(true);
          toast.success(data.detail || 'New device detected! Check your email for the 6-digit OTP.');
          return;
        }

        await completeLogin(data);
      } catch (err: any) {
        console.error(err);
        toast.error(err?.response?.data?.detail || 'Google authentication failed.');
      }
    };

    const initGoogleSignIn = () => {
      if (typeof window !== 'undefined' && (window as any).google) {
        const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '1047195484803-r1v0nkr3bdf2d8i4a7f05h1s3990fbfg.apps.googleusercontent.com';
        (window as any).google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleCredentialResponse,
        });

        if (buttonRef.current) {
          (window as any).google.accounts.id.renderButton(buttonRef.current, {
            theme: 'dark',
            size: 'large',
            type: 'standard',
            text: 'continue_with',
            shape: 'rectangular',
            logo_alignment: 'left',
          });
        }
      }
    };

    if ((window as any).google) {
      initGoogleSignIn();
      return;
    }

    const interval = setInterval(() => {
      if ((window as any).google) {
        initGoogleSignIn();
        clearInterval(interval);
      }
    }, 300);

    return () => clearInterval(interval);
  }, []);

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCredential || !otp.trim()) {
      toast.error('Please enter the 6-digit OTP from your email.');
      return;
    }
    setVerifyingOtp(true);
    try {
      const device_id = getOrCreateDeviceId();
      const { data } = await authService.googleAuth({
        token: pendingCredential,
        device_id: device_id || undefined,
        otp: otp.trim(),
      });
      await completeLogin(data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Invalid or expired OTP.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  if (otpRequired) {
    return (
      <form onSubmit={handleVerifyOtp} className="w-full space-y-3 text-left">
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          New device detected. Enter the 6-digit OTP sent to your email to switch your active device.
        </div>
        <input
          type="text"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="6-digit OTP"
          maxLength={6}
          className="w-full rounded-xl bg-dark-950 border border-dark-700 px-3.5 py-2.5 text-sm text-white text-center tracking-widest focus:outline-none focus:border-neb-500"
          autoFocus
        />
        <button
          type="submit"
          disabled={verifyingOtp}
          className="w-full py-2.5 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition disabled:opacity-60"
        >
          {verifyingOtp ? 'Loading...' : 'Verify & Continue'}
        </button>
      </form>
    );
  }

  return (
    <div className="w-full flex justify-center py-1">
      <div ref={buttonRef} className="w-full"></div>
    </div>
  );
}
