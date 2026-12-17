'use client';
import { useFormStatus } from 'react-dom';

export default function SubmitButton({ label, busy, className = 'btn' }: { label: string; busy: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-disabled={pending}>{pending ? busy : label}</button>;
}
