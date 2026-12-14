import { PortableText } from "@portabletext/react";
import { client } from "@/sanity/lib/client";
import { urlFor } from "@/sanity/lib/image";
import { arial } from "../lib/format";
import { PAGES, pageMetadata } from "../lib/seo";

export const revalidate = 3600;
export const metadata = pageMetadata(PAGES.about);

// Same Sanity "About" page the current site shows in its About drawer, so edits in
// the Studio show up in both places.
async function getAbout() {
  return client.fetch(`*[_type == "page" && Title == "About"][0]{ Header, Content }`);
}

const components = {
  block: {
    normal: ({ children }) => <p className={`${arial} text-[16px] leading-[1.5]`}>{children}</p>,
    h2: ({ children }) => (
      <h2 className={`${arial} pt-[12px] text-[24px] leading-[1.3]`}>{children}</h2>
    ),
  },
  marks: {
    link: ({ value, children }) => {
      const external = /^https?:/.test(value?.href ?? "");
      return (
        <a
          href={value?.href}
          className="underline hover:no-underline"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {children}
          {external && <span className="sr-only"> (opens in new tab)</span>}
        </a>
      );
    },
  },
  types: {
    image: ({ value }) => (
      <img
        src={urlFor(value).width(800).fit("max").auto("format").url()}
        alt={value.alt || ""}
        loading="lazy"
        className="w-full rounded-[10px]"
      />
    ),
  },
};

export default async function V2AboutPage() {
  const about = await getAbout();
  // Drop empty paragraphs (the CMS content has a blank spacer line)
  const content = (about?.Content ?? []).filter(
    (b) => b._type !== "block" || b.children?.some((c) => c.text?.trim())
  );

  return (
    <article className="flex max-w-[640px] flex-col gap-[16px] pb-10 pt-[8px]">
      <h1 className={`${arial} text-[32px] font-bold leading-[1.2]`}>
        {about?.Header ?? "About Art Board"}
      </h1>
      <PortableText value={content} components={components} />
    </article>
  );
}
