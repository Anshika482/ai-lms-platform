import { AlertCircle, CheckCircle2 } from 'lucide-react';

export const checkPasswordRules = (password = '') => ({
  hasLowercase: /[a-z]/.test(password),
  hasUppercase: /[A-Z]/.test(password),
  hasSymbol: /[^A-Za-z0-9]/.test(password),
});

export const isPasswordPolicyMet = (password = '') => {
  const rules = checkPasswordRules(password);
  return password.length >= 8 && rules.hasLowercase && rules.hasUppercase && rules.hasSymbol && /[0-9]/.test(password);
};

export function PasswordRequirementsChecklist({ password }) {
  if (!password) return null;

  const { hasLowercase, hasUppercase, hasSymbol } = checkPasswordRules(password);

  const items = [
    {
      key: 'lowercase',
      met: hasLowercase,
      metText: 'At least one lowercase letter',
      missingText: 'You missed a lowercase letter.',
    },
    {
      key: 'uppercase',
      met: hasUppercase,
      metText: 'At least one uppercase letter',
      missingText: 'You missed an uppercase letter.',
    },
    {
      key: 'symbol',
      met: hasSymbol,
      metText: 'At least one symbol',
      missingText: 'You missed a symbol.',
    },
  ];

  return (
    <ul className="mt-2 space-y-1 text-xs" aria-live="polite">
      {items.map((item) => (
        <li
          key={item.key}
          className={`flex items-center gap-1.5 ${
            item.met ? 'text-[#3C8D78]' : 'text-[#73777D]'
          }`}
        >
          {item.met ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#3C8D78]" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#D9A441]" />
          )}
          <span>{item.met ? item.metText : item.missingText}</span>
        </li>
      ))}
    </ul>
  );
}

export function PasswordMatchStatus({ password, confirmPassword }) {
  if (!password && !confirmPassword) return null;

  const matches = password === confirmPassword && confirmPassword.length > 0;

  return (
    <p
      className={`mt-1.5 flex items-center gap-1.5 text-xs ${
        matches ? 'text-[#3C8D78]' : 'text-[#E87963]'
      }`}
      aria-live="polite"
    >
      {matches ? (
        <>
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#3C8D78]" />
          <span>Passwords match.</span>
        </>
      ) : (
        <>
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#E87963]" />
          <span>Passwords do not match.</span>
        </>
      )}
    </p>
  );
}
