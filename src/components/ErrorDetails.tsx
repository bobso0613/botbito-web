export interface ErrorDetailsProps {
  /** Invoked when retry is activated; the parent owns recovery state. */
  retryOnClick: () => void;
  message?: string;
  hint?: string;
}

/**
 * Renders a full-area retryable error state without owning recovery state.
 * @param root0 - Component properties.
 * @param root0.retryOnClick - Callback for the retry control.
 * @param root0.message - Primary error message.
 * @param root0.hint - Supporting recovery hint.
 * @returns The error panel.
 */
const ErrorDetails = ({
  retryOnClick,
  message = 'Botbito data could not be loaded.',
  hint = 'Check your connection and try again.',
}: ErrorDetailsProps) => {
  return (
    <div className="border border-dashed border-red-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 min-h-60">
      <div className="text-center text-2xl font-semibold text-red-200">{message}</div>
      <button
        type="button"
        onClick={retryOnClick}
        className="text-center text-3xl font-semibold underline text-red-100 cursor-pointer"
      >
        Click me to retry
      </button>
      <div className="text-center text-2xl font-semibold text-red-200">{hint}</div>
    </div>
  );
};

export default ErrorDetails;
