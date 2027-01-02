import Link from "next/link";
import { arial } from "../lib/format";

const INSTAGRAM_URL = "https://www.instagram.com/bayareaartboard/";

export default function Header() {
  return (
    <header className={`${arial} relative flex h-[32px] items-center justify-between px-2 text-[16px] lg:px-0`}>
      <Link href="/v2" aria-label="Art Board home" className="flex shrink-0 items-center gap-[6px]">
        <img src="/v2/logo.svg" alt="" width={30} height={26} />
        ART BOARD
      </Link>
      <p className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
        A BAY AREA VISUAL ARTS DIRECTORY
      </p>
      {/* No mobile menu in v2 yet, so phones get these links directly */}
      <div className="flex items-center gap-[4px]">
        <Link href="/v2/about" className="hover:underline">
          ABOUT
        </Link>
        {/* The padding makes a comfortable tap target; the margin keeps the icon itself on
            the header's right edge */}
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Art Board on Instagram (opens in new tab)"
          className="-mr-[8px] shrink-0 rounded-[10px] p-[8px] [@media(hover:hover)]:hover:bg-[#f5f5f5]"
        >
          <img src="/v2/icons/instagram.svg" alt="" width={16} height={16} />
        </a>
      </div>
    </header>
  );
}
