'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { authService, paymentService } from '@/services';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CheckCircle2, Copy, Link2, Coins, X, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, setUser, fetchUser } = useAuthStore();
  const [name, setName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ old_password: '', new_password: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [showCoinModal, setShowCoinModal] = useState(false);
  const [coinPhone, setCoinPhone] = useState('');
  const [coinGateway, setCoinGateway] = useState<'CM_MTNMOMO' | 'CM_ORANGE'>('CM_MTNMOMO');
  const [buyingCoins, setBuyingCoins] = useState(false);

  useEffect(() => {
    fetchUser().catch(() => {});
  }, [fetchUser]);

  const isSubscribed = Boolean(user?.is_subscribed || user?.is_staff);
  const aiCoins = user?.ai_coins ?? Math.floor((user?.ai_tokens_balance || 0) / 1000);

  const handleBuyCoins = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coinPhone.trim()) {
      toast.error('Enter your Mobile Money phone number.');
      return;
    }
    setBuyingCoins(true);
    try {
      const res = await paymentService.initiateCoinPurchase(coinPhone.trim(), coinGateway);
      toast.success(res.data?.detail || 'Check your phone to approve the 1,000 XAF payment.');
      setShowCoinModal(false);
      setCoinPhone('');
      setTimeout(() => fetchUser().catch(() => {}), 8000);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to initiate coin purchase.');
    } finally {
      setBuyingCoins(false);
    }
  };

  // Referral states
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [momoNumber, setMomoNumber] = useState('');
  const [momoName, setMomoName] = useState('');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await authService.updateProfile({ full_name: name });
      setUser(data);
      toast.success('Saved!');
    } catch {
      toast.error('Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handlePw = async (e: React.FormEvent) => {
    e.preventDefault(); setPwLoading(true);
    try {
      await authService.changePassword(pw);
      toast.success('Password changed!');
      setPw({ old_password: '', new_password: '' });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleCopy = () => {
    if (user?.referral_code) {
      navigator.clipboard.writeText(user.referral_code);
      setCopied(true);
      toast.success('Referral code copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyLink = () => {
    if (user?.referral_code) {
      const link = `${window.location.origin}/auth/register?ref=${user.referral_code}`;
      navigator.clipboard.writeText(link);
      setCopiedLink(true);
      toast.success('Referral link copied!');
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!momoNumber.trim() || !momoName.trim()) {
      toast.error('Both Mobile Money details are required.');
      return;
    }
    setWithdrawing(true);
    try {
      const { data } = await authService.withdrawReferral(momoNumber, momoName);
      toast.success(data.detail || 'Withdrawal request submitted successfully!');
      setUser(data.user); // updates local balance to 0
      setShowWithdrawModal(false);
      setMomoNumber('');
      setMomoName('');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Withdrawal failed.');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <h1 className="font-bold text-2xl text-white mb-8">Profile</h1>
      
      {/* Profile Header Card */}
      <div className="card p-5 mb-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-neb-600 flex items-center justify-center text-lg font-bold text-white shrink-0">
          {(user?.full_name || user?.email || '?')[0].toUpperCase()}
        </div>
        <div>
          <p className="font-semibold text-white">{user?.full_name || 'No name'}</p>
          <p className="text-sm text-gray-500">{user?.email}</p>
          <div className="mt-1">
            {user?.is_verified ? (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3 mr-1" />Verified
              </Badge>
            ) : (
              <Badge variant="warning">Unverified</Badge>
            )}
          </div>
        </div>
      </div>

      {/* Performance & Timetable Link Card */}
      <Link
        href="/dashboard/performance"
        className="card p-4 mb-4 border border-cyan-500/25 bg-gradient-to-r from-cyan-950/25 via-dark-900 to-dark-950 flex items-center justify-between gap-4 hover:border-cyan-400/50 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Activity className="h-5 w-5 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white">Performance &amp; Study Timetable</p>
            <p className="text-xs text-gray-400">Track study hours, lab time, and set email reminders</p>
          </div>
        </div>
        <span className="shrink-0 px-3 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-bold">
          Open →
        </span>
      </Link>

      {/* AI Coins Card */}
      <div className="card p-5 mb-4 border border-amber-500/25 bg-gradient-to-r from-amber-950/25 via-dark-900 to-dark-950 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Coins className="h-5 w-5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">AI Coins</p>
            <p className="text-2xl font-extrabold text-amber-400 leading-tight">
              {aiCoins.toLocaleString()} <span className="text-xs font-semibold text-gray-400">coins</span>
            </p>
           
          </div>
        </div>
        {isSubscribed ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowCoinModal(true)}
            className="shrink-0 bg-amber-500 hover:bg-amber-400 text-dark-950 font-bold"
          >
            + Buy 1,000 Coins
          </Button>
        ) : (
          <Link
            href="/pricing"
            className="shrink-0 px-3.5 py-2 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition"
          >
            Subscribe (2,500 Coins)
          </Link>
        )}
      </div>

      {/* Referral Program Card */}
      <div className="card p-5 mb-4 flex flex-col gap-4 border border-neb-600/20 bg-dark-900/40">
        <h2 className="font-bold text-white text-lg flex items-center gap-2">
          <span>Refer & Earn</span>
          <Badge variant="secondary" className="text-xs">Up to 500 FRS / Friend (1,000 FRS for Ambassadors)</Badge>
        </h2>
        <p className="text-sm text-gray-400">
          Share your link and earn
        </p>

        {/* Referral code + link */}
        <div className="flex flex-wrap gap-2">
          <Input
            label="Your Referral Code"
            value={user?.referral_code || ''}
            disabled
            className="bg-dark-950 border-dark-800 text-white font-mono text-center font-bold tracking-wider w-full"
          />
          <div className="flex gap-2 w-full">
            <Button onClick={handleCopy} variant="secondary" className="flex-1 h-[42px]" title="Copy code">
              {copied ? <CheckCircle2 className="h-4 w-4 mr-1 text-emerald-400" /> : <Copy className="h-4 w-4 mr-1" />}
              {copied ? 'Copied' : 'Copy Code'}
            </Button>
            <Button onClick={handleCopyLink} variant="secondary" className="flex-1 h-[42px]" title="Copy referral link">
              {copiedLink ? <CheckCircle2 className="h-4 w-4 mr-1 text-emerald-400" /> : <Link2 className="h-4 w-4 mr-1" />}
              {copiedLink ? 'Copied!' : 'Copy Link'}
            </Button>
          </div>
        </div>

        {/* Balance & Withdraw action */}
        <div className="mt-2 p-4 rounded-lg bg-dark-950/60 border border-dark-850 flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Referral Balance</p>
            <p className="text-2xl font-extrabold text-neb-400 mt-1">{user?.referral_balance || 0} FRS</p>
          </div>
          <Button
            onClick={() => setShowWithdrawModal(true)}
            disabled={!user?.referral_balance || user.referral_balance <= 0}
            size="sm"
            className="shadow-neb"
          >
            Withdraw All
          </Button>
        </div>
      </div>

      {/* Edit Info Card */}
      <div className="card p-5 mb-4 flex flex-col gap-4">
        <h2 className="font-semibold text-white text-sm">Edit Info</h2>
        <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} />
        <Input label="Email" value={user?.email || ''} disabled helperText="Cannot change email" />
        <Button onClick={handleSave} isLoading={saving} className="self-start" size="sm">Save</Button>
      </div>

      {/* Change Password Card */}
      {/* <div className="card p-5">
        <h2 className="font-semibold text-white text-sm mb-4">Change Password</h2>
        <form onSubmit={handlePw} className="flex flex-col gap-3">
          <Input label="Current password" type="password" value={pw.old_password} onChange={e => setPw(p => ({ ...p, old_password: e.target.value }))} required />
          <Input label="New password" type="password" value={pw.new_password} onChange={e => setPw(p => ({ ...p, new_password: e.target.value }))} required />
          <Button type="submit" isLoading={pwLoading} variant="secondary" size="sm" className="self-start">Update</Button>
        </form>
      </div> */}

      {/* Withdrawal Form Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="card p-6 max-w-md w-full shadow-2xl border border-neb-600/30 bg-dark-900 text-left animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-white mb-2">Request Withdrawal</h3>
            <p className="text-gray-400 text-xs mb-4">
              Enter your Mobile Money details to receive your total referral earnings of <strong className="text-neb-400">{user?.referral_balance} FRS</strong>.
            </p>
            <form onSubmit={handleWithdraw} className="flex flex-col gap-4">
              <Input
                label="Mobile Money Number"
                placeholder="e.g. 67XXXXXXX or 68XXXXXXX"
                value={momoNumber}
                onChange={e => setMomoNumber(e.target.value)}
                required
              />
              <Input
                label="Mobile Money Name"
                placeholder="Name registered on the MOMO account"
                value={momoName}
                onChange={e => setMomoName(e.target.value)}
                required
              />
              <div className="flex gap-3 mt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1"
                  disabled={withdrawing}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={withdrawing}
                  className="flex-1 shadow-neb"
                >
                  Withdraw
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Buy Coins Modal */}
      {showCoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-dark-900 border border-dark-700 p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowCoinModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-white p-1.5 rounded-xl hover:bg-dark-800"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <Coins className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Buy +1,000 AI Coins</h3>
                <p className="text-xs text-gray-400">1,000 coins for 1,000 XAF</p>
              </div>
            </div>
            <form onSubmit={handleBuyCoins} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'CM_MTNMOMO' as const, label: 'MTN MoMo' },
                    { id: 'CM_ORANGE' as const, label: 'Orange Money' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setCoinGateway(g.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                        coinGateway === g.id
                          ? 'bg-neb-600/20 border-neb-500 text-white'
                          : 'bg-dark-950 border-dark-700 text-gray-400'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
              <Input
                label="Mobile Money Number"
                type="tel"
                placeholder="6XXXXXXXX"
                value={coinPhone}
                onChange={(e) => setCoinPhone(e.target.value)}
                required
              />
              <Button
                type="submit"
                isLoading={buyingCoins}
                className="w-full bg-amber-500 hover:bg-amber-400 text-dark-950 font-bold"
              >
                Pay 1,000 XAF for 1,000 Coins
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
