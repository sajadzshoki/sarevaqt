import type { Icon } from "@tabler/icons-react";

interface AmenityTileProps {
  icon: Icon;
  label: string;
}

/**
 * List tile with an outline icon over a label (amenities, and anything shaped
 * like them). It renders the `<li>` itself so the styled box is the grid item
 * and every tile stretches to the row height. Below `xs` a long label wraps;
 * every label then centres in the same two-line space.
 */
export function AmenityTile({ icon: AmenityIcon, label }: AmenityTileProps) {
  return (
    <li className="flex flex-col items-center gap-1 rounded-md border border-border bg-gradient-card px-0.5 py-2.5 text-center shadow-card">
      <AmenityIcon className="icon-lg text-primary" aria-hidden="true" />
      <span className="flex min-h-10 items-center text-small text-text xs:min-h-0">{label}</span>
    </li>
  );
}
