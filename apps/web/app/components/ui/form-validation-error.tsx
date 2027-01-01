interface FormValidationErrorProps {
  message?: string;
  testId?: string;
}

export function FormValidationError({ message, testId }: FormValidationErrorProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="min-w-0 text-sm text-error-600 [overflow-wrap:anywhere]"
      data-testid={testId}
    >
      {message}
    </div>
  );
}
