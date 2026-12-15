import { AlertCircle } from 'lucide-react';

export interface FormErrorSummaryProps {
  message?: string | null;
  fieldErrors: Record<string, string>;
  fieldLabels?: Record<string, string>;
}

function formatFieldName(field: string, fieldLabels?: Record<string, string>): string {
  if (fieldLabels?.[field]) return fieldLabels[field]!;
  return field
    .replace(/\./g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase());
}

export function FormErrorSummary({ message, fieldErrors, fieldLabels }: FormErrorSummaryProps) {
  const entries = Object.entries(fieldErrors).filter(([, msg]) => Boolean(msg));
  if (!message && entries.length === 0) return null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-1.5 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-3 text-xs text-[#991B1B]"
    >
      <div className="flex items-start gap-2 font-semibold">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" />
        <span>{message ?? 'Please fix the following validation errors:'}</span>
      </div>
      {entries.length > 0 ? (
        <ul className="list-disc space-y-0.5 pl-6 text-[#991B1B]">
          {entries.map(([field, errMsg]) => (
            <li key={field}>
              <span className="font-semibold">{formatFieldName(field, fieldLabels)}:</span> {errMsg}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
