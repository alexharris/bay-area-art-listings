import Image from "next/image";
import Link from "next/link";
import { arial, inter } from "../lib/format";

export default function Header() {
  return (
    <header className="relative flex h-[63px] items-center justify-between px-2 lg:px-0">
      <Link href="/v2" aria-label="Art Board home" className="-ml-[5px] shrink-0 lg:ml-0">
        <Image src="/v2/logo.png" alt="Art Board" width={67} height={64} priority />
      </Link>
      <p className={`${arial} absolute left-1/2 hidden -translate-x-1/2 text-[20px] lg:block`}>
        A BAY AREA VISUAL ARTS DIRECTORY
      </p>
      {/* No About page or mobile menu in v2 yet */}
      <span className={`${inter} text-[12px]`}>
        <span className="hidden lg:inline">ABOUT</span>
        <span className="lg:hidden">MENU</span>
      </span>
    </header>
  );
}
