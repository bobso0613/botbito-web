export interface PlaceholderDetailsProps {
  message?: string;
}

/**
 * Renders a neutral empty-state placeholder for a dashboard section.
 * @param root0 - Component properties.
 * @param root0.message - Message displayed in the centered panel.
 * @returns The empty-state panel.
 */
const PlaceholderDetails = ({
  message = 'No Botbito data is available.',
}: PlaceholderDetailsProps) => {
  return (
    <div className="border border-dashed border-gray-400 rounded-2xl p-12 flex items-center justify-center min-h-60">
      <p className="text-center text-3xl font-semibold text-gray-600">{message}</p>
    </div>
  );
};

export default PlaceholderDetails;
