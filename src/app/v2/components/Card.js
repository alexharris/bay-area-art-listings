// Container for one exhibition, event or venue in a list. Square corners on phones,
// rounded on desktop.
export const card = "border border-[#e3e3e3] bg-white p-[12px] lg:rounded-[8px]";
// Same, for a card with an image: on phones the image runs edge to edge and only the
// text below it is padded (cardText); on desktop it's a padded row with a thumbnail.
export const imageCard = "flex flex-col border border-[#e3e3e3] bg-white lg:flex-row lg:gap-[12px] lg:rounded-[8px] lg:p-[12px]";
export const cardImage = "aspect-[11/8] w-full shrink-0 overflow-hidden bg-[#f2f2f2] lg:size-[150px] lg:rounded-[4px]";
export const cardText = "p-[12px] lg:p-0";
