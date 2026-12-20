/**
 * Displays an operation result only while a message is present.
 *
 * Error messages use an `alert` live region; successful messages use `status`.
 * @param message - Message display configuration.
 * @param message.message - Text to display, or `null` to render nothing.
 * @param message.tone - Visual and accessibility treatment; defaults to `success`.
 * @returns The status element, or `null` when the message is empty.
 */
export const ActionMessage = ({
  message,
  tone = 'success',
}: {
  message: string | null;
  tone?: 'success' | 'error';
}) => {
  if (message === null || message === '') return null;
  return (
    <output
      role={tone === 'error' ? 'alert' : undefined}
      className={`mt-3 rounded-lg border px-3 py-2 text-sm ${
        tone === 'error'
          ? 'border-red-900 bg-red-950/40 text-red-200'
          : 'border-emerald-900 bg-emerald-950/40 text-emerald-200'
      }`}
    >
      {message}
    </output>
  );
};
