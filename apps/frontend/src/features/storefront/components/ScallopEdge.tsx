/**
 * A row of half circles hanging from the section above, like the paper edge of a cake plate.
 * `className` gives its color (a `text-*` class) and any spacing.
 */
export function ScallopEdge({ className = '' }: Readonly<{ className?: string }>) {
  return <div aria-hidden="true" className={`scallop-edge -mb-px w-full ${className}`} />;
}
