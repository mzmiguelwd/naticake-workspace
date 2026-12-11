import { LayoutGrid, ShoppingCart } from 'lucide-react';

import { formatWhatsAppText, parseMessage, type TextPiece } from '../chats.format';
import { CHATS_MESSAGES } from '../chats.constants';

function Piece({ piece, inverted }: Readonly<{ piece: TextPiece; inverted: boolean }>) {
  switch (piece.kind) {
    case 'bold':
      return <strong className="font-bold">{piece.value}</strong>;
    case 'italic':
      return <em>{piece.value}</em>;
    case 'strike':
      return <s>{piece.value}</s>;
    case 'link':
      return (
        <a
          href={piece.value}
          target="_blank"
          rel="noreferrer noopener"
          className={`break-all underline underline-offset-2 ${inverted ? 'text-on-primary' : 'text-primary'}`}
        >
          {piece.value}
        </a>
      );
    case 'text':
      return <>{piece.value}</>;
  }
}

interface MessageContentProps {
  text: string;
  /** Staff bubbles have a dark background. */
  inverted?: boolean;
}

/** A WhatsApp message as the customer saw it: styles, links, buttons and catalog notes. */
export function MessageContent({ text, inverted = false }: Readonly<MessageContentProps>) {
  const { body, extra } = parseMessage(text);
  const chipClass = inverted
    ? 'border-on-primary/30 text-on-primary'
    : 'border-primary/25 bg-surface-container-lowest text-primary';

  return (
    <>
      {body && (
        <p className="whitespace-pre-wrap break-words">
          {formatWhatsAppText(body).map((piece, index) => (
            <Piece key={index} piece={piece} inverted={inverted} />
          ))}
        </p>
      )}

      {extra?.kind === 'options' && (
        <ul className={`flex flex-wrap gap-1.5 ${body ? 'mt-2' : ''}`}>
          {extra.items.map((item) => (
            <li
              key={item}
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${chipClass}`}
            >
              {item}
            </li>
          ))}
        </ul>
      )}

      {extra?.kind === 'catalog' && (
        <p
          className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${chipClass}`}
        >
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          {CHATS_MESSAGES.catalogSent(extra.count)}
        </p>
      )}

      {extra?.kind === 'cart' && (
        <p className="inline-flex items-center gap-1.5 font-semibold">
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          {CHATS_MESSAGES.cartSent(extra.units)}
        </p>
      )}
    </>
  );
}
