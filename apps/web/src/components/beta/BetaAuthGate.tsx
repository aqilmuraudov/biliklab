import { useState } from 'react';
import type { FormEvent } from 'react';
import { GraduationCap, KeyRound, LogIn, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import type { AuthResponse, ExamGroup, Grade } from '@biliklab/shared';
import { ApiClientError, apiClient } from '../../lib/apiClient';
import { ErrorNote, PrimaryButton, SelectInput, TextInput } from './BetaUi';

export interface BetaAuthGateProps {
  onAuthenticated: (result: AuthResponse) => void;
}

type Mode = 'login' | 'register';

const GRADE_OPTIONS = [
  { value: '11', label: '11-ci sinif' },
  { value: '10', label: '10-cu sinif' },
  { value: '9', label: '9-cu sinif' },
];

const GROUP_OPTIONS = [
  { value: '1', label: 'I qrup (Riyaziyyat-İnformatika)' },
  { value: '2', label: 'II qrup (İqtisadiyyat)' },
  { value: '3', label: 'III qrup (Humanitar)' },
  { value: '4', label: 'IV qrup (Təbiət)' },
  { value: '5', label: 'V qrup (Xarici dil)' },
];

/**
 * Şagird Beta girişi: canlı `POST /auth/login` və `POST /auth/register`.
 * Demo düyməsi ofisdə bir kliklə real sessiya açır (`aysel@biliklab.az`).
 */
export function BetaAuthGate({ onAuthenticated }: BetaAuthGateProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [grade, setGrade] = useState('11');
  const [examGroup, setExamGroup] = useState('1');
  const [busy, setBusy] = useState<'login' | 'register' | 'otp' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy('login');

    try {
      const result = await apiClient.auth.login({
        identifier: identifier.trim(),
        password,
        platform: 'web',
      });
      onAuthenticated(result);
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : 'Giriş alınmadı.');
    } finally {
      setBusy(null);
    }
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Şifrələr uyğun gəlmir.');
      return;
    }

    if (!otpSent) {
      setBusy('otp');
      try {
        await apiClient.auth.sendVerification({
          channel: 'email',
          target: email.trim(),
          purpose: 'register',
        });
        setOtpSent(true);
      } catch (reason) {
        setError(reason instanceof ApiClientError ? reason.message : 'Təsdiq kodu göndərilmədi.');
      } finally {
        setBusy(null);
      }
      return;
    }

    setBusy('register');
    try {
      const result = await apiClient.auth.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        verificationCode: verificationCode.replace(/\D/g, '').slice(0, 6),
        grade: Number(grade) as Grade,
        examGroup: Number(examGroup) as ExamGroup,
        targetScore: 200,
      });
      onAuthenticated(result);
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : 'Qeydiyyat alınmadı.');
    } finally {
      setBusy(null);
    }
  };


  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      <section>
        <span className="bl-pill text-muted">
          <ShieldCheck size={13} strokeWidth={2} className="text-brand" />
          Şagird Kabineti · DİM 2026
        </span>

        <h1 className="mt-4 font-display text-[28px] font-extrabold leading-tight text-ink sm:text-[36px]">
          Gündə 25 dəqiqə ilə DİM hədəfinə çat.
        </h1>

        <p className="mt-3 max-w-[46ch] text-[14px] leading-relaxed text-muted">
          Riyaziyyat, Azərbaycan dili və İngilis dili üzrə qısa dərslər, real DİM sınaqları,
          addım-addım AI Müəllim izahı və valideyn nəzarəti bir yerdə.
        </p>

        <ul className="mt-5 space-y-2.5">
          {[
            { icon: GraduationCap, text: 'Bu gün paneli: streak, XP, proqnoz bal / 300' },
            { icon: Sparkles, text: 'Adaptiv diaqnostika baza boşluqlarını avtomatik tapır' },
            { icon: KeyRound, text: 'Pro abunəlik ilə bütün sınaqlar açılır' },
          ].map((item) => (
            <li key={item.text} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-brand">
                <item.icon size={15} strokeWidth={2} />
              </span>
              <span className="text-[12.5px] leading-snug text-muted">{item.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bl-card p-5 sm:p-6">
        <div className="flex gap-1 rounded-control bg-subtle p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-[10px] text-[12.5px] font-semibold transition-colors ${
              mode === 'login' ? 'bg-surface text-ink shadow-card' : 'text-muted'
            }`}
          >
            <LogIn size={14} strokeWidth={2} />
            Giriş
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-[10px] text-[12.5px] font-semibold transition-colors ${
              mode === 'register' ? 'bg-surface text-ink shadow-card' : 'text-muted'
            }`}
          >
            <UserPlus size={14} strokeWidth={2} />
            Qeydiyyat
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-4 space-y-3" noValidate>
            <TextInput
              id="beta-login-identifier"
              label="E-poçt / telefon / BL-XXXXX"
              value={identifier}
              onChange={setIdentifier}
              placeholder="aysel@biliklab.az"
              autoComplete="username"
            />
            <TextInput
              id="beta-login-password"
              label="Şifrə"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              autoComplete="current-password"
            />

            {error ? <ErrorNote message={error} /> : null}

            <PrimaryButton type="submit" fullWidth busy={busy === 'login'}>
              Daxil ol
            </PrimaryButton>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="mt-4 space-y-3" noValidate>
            <TextInput
              id="beta-register-name"
              label="Ad və soyad"
              value={fullName}
              onChange={setFullName}
              placeholder="Aysel Məmmədova"
              autoComplete="name"
            />
            <TextInput
              id="beta-register-email"
              label="E-poçt"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="aysel@biliklab.az"
              autoComplete="email"
            />
            <TextInput
              id="beta-register-password"
              label="Şifrə"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="Ən azı 8 simvol, hərf və rəqəm"
              autoComplete="new-password"
            />
            <TextInput
              id="beta-register-confirm-password"
              label="Təkrar şifrə"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Şifrəni yenidən yazın"
              autoComplete="new-password"
            />
            {otpSent ? (
              <TextInput
                id="beta-register-otp"
                label="6 rəqəmli e-poçt təsdiq kodu"
                value={verificationCode}
                onChange={(val) => setVerificationCode(val.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
              />
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <SelectInput id="beta-register-grade" label="Sinif" value={grade} onChange={setGrade} options={GRADE_OPTIONS} />
              <SelectInput
                id="beta-register-group"
                label="İmtahan qrupu"
                value={examGroup}
                onChange={setExamGroup}
                options={GROUP_OPTIONS}
              />
            </div>

            {error ? <ErrorNote message={error} /> : null}

            <PrimaryButton type="submit" fullWidth busy={busy === 'register' || busy === 'otp'}>
              {otpSent ? 'Təsdiqlə və hesab yarat' : 'Təsdiq kodu göndər'}
            </PrimaryButton>
          </form>
        )}
      </section>
    </div>
  );
}

export default BetaAuthGate;
