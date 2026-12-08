import Image from "next/image";
import Link from "next/link";
import { arial } from "../lib/format";

export default function Header() {
  return (
    <header className="relative flex h-[48px] items-center justify-between px-2 lg:px-0">
      <Link href="/v2" aria-label="Art Board home" className="-ml-[5px] shrink-0 lg:ml-0">
        <Image src="/v2/logo.png" alt="Art Board" width={50} height={48} priority />
      </Link>
      <p className={`${arial} absolute left-1/2 hidden -translate-x-1/2 text-[20px] lg:block`}>
        A BAY AREA VISUAL ARTS DIRECTORY
      </p>
      {/* No mobile menu in v2 yet, so phones get the About link directly */}
      <Link href="/v2/about" className={`${arial} text-[12px] hover:underline`}>
        ABOUT
      </Link>
    </header>
  );
}
