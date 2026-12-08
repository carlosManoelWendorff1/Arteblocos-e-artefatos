type Props = { className?: string; title?: string };

/** Monograma "a b f" da marca, desenhado em vetor. Usa a cor atual do texto. */
export function Monograma({ className, title }: Props) {
  return (
    <svg
      viewBox="0 0 138 148"
      className={className}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect x="13" y="0" width="12" height="42" />
      <rect x="0" y="53" width="64" height="12" />
      <rect x="13" y="76" width="12" height="72" />
      <rect x="43" y="0" width="12" height="148" />
      <path fillRule="evenodd" d="M43 53H138V148H43Z M55 65V136H126V65Z" />
      <rect x="68" y="76" width="47" height="47" />
    </svg>
  );
}
