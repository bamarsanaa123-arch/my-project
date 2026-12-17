'use client';
import { useFormStatus } from 'react-dom';

export default function SubmitButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return <button className="btn" disabled={pending} aria-disabled={pending}>{pending ? busy : label}</button>;
}
