import type { Message } from "@/lib/captcha";
import Tick from "../Tick";

interface Props {
  message: Message;
  /** Which reply goes first, so position doesn't decide the answer. */
  flipped: boolean;
  picked: string[];
  onPick: (id: string, at: number) => void;
}

export default function Reply({ message, flipped, picked, onPick }: Props) {
  const options = message.replies.map((text, i) => ({ id: String(i + 1), text }));
  if (flipped) options.reverse();

  return (
    <div className="captcha-stage reply">
      <div className="reply-message">
        <p className="reply-from">
          <strong>{message.from}</strong> <span>{message.when}</span>
        </p>
        <p className="reply-text">{message.text}</p>
      </div>
      <ul>
        {options.map(({ id, text }) => (
          <li key={id}>
            <button type="button" className="reply-option" aria-pressed={picked.includes(id)} onClick={(event) => onPick(id, event.timeStamp)}>
              {text}
              <Tick />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
