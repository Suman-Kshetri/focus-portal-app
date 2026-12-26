import Image from 'next/image';
import Link from 'next/link';
import { site } from '@/lib/site';

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold">
      <Image
        src="/logo.png"
        alt=""
        width={32}
        height={32}
        className="size-8 rounded-md object-cover"
      />
      {site.name}
    </Link>
  );
}
