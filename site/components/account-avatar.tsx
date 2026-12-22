import { Avatar } from '@heroui/react';
import { UserRound } from 'lucide-react';
import { useCallback, useState } from 'react';

const buttonAvatarClass =
  'pointer-events-none absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-transparent';
const menuAvatarClass =
  'pointer-events-none size-8 shrink-0 rounded-full bg-transparent';

function hasControlCharacter(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** http(s) URLs or a same-site path. Rejects other schemes and protocol-relative URLs. */
export function safeAccountImageSrc(
  image: string | null | undefined
): string | null {
  if (typeof image !== 'string') return null;
  if (hasControlCharacter(image) || image.includes('\\')) return null;
  const value = image.trim();
  if (!value || /\s/.test(value)) return null;
  if (value.startsWith('/')) {
    if (value.startsWith('//')) return null;
    return value;
  }
  try {
    const url = new URL(value);
    if (url.username || url.password || !url.hostname) return null;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}

function UserIcon({ hidden = false }: { hidden?: boolean }) {
  return (
    <UserRound
      aria-hidden="true"
      className={hidden ? 'invisible size-4 shrink-0' : 'size-4 shrink-0'}
    />
  );
}

function AccountAvatarImage({
  src,
  placement,
  onError,
}: {
  src: string;
  placement: 'button' | 'menu';
  onError: () => void;
}) {
  const onLoadingStatusChange = useCallback(
    (status: string) => {
      if (status === 'error') onError();
    },
    [onError]
  );
  return (
    <Avatar
      aria-hidden="true"
      size={placement === 'menu' ? 'sm' : undefined}
      className={placement === 'button' ? buttonAvatarClass : menuAvatarClass}
    >
      <Avatar.Image
        alt=""
        className="object-cover"
        referrerPolicy="no-referrer"
        src={src}
        onLoadingStatusChange={onLoadingStatusChange}
      />
      <Avatar.Fallback className="bg-transparent">
        <UserIcon />
      </Avatar.Fallback>
    </Avatar>
  );
}

export function AccountAvatar({
  image,
  placement,
}: {
  image?: string | null;
  placement: 'button' | 'menu';
}) {
  const src = safeAccountImageSrc(image);
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);
  const showImage = src !== null && !failed;
  const avatar = showImage ? (
    <AccountAvatarImage src={src} placement={placement} onError={onError} />
  ) : null;

  if (placement === 'button') {
    return (
      <>
        {avatar}
        <UserIcon hidden={showImage} />
      </>
    );
  }

  return (
    <span className="inline-flex size-8 shrink-0 items-center justify-center">
      {avatar ?? <UserIcon />}
    </span>
  );
}
