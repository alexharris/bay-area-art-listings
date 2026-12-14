// Placeholder for the detail pages' content column while the server renders them, so a
// click answers straight away. The map beside it (desktop) is the layout's and stays put.
export default function DetailSkeleton() {
  return (
    <div className="flex animate-pulse flex-col motion-reduce:animate-none gap-[15px] pb-6" aria-busy="true" aria-label="Loading">
      <div className="h-[30px] w-[72px] rounded-[10px] bg-[#f5f5f5]" />
      <div className="aspect-video w-full bg-[#f2f2f2]" />
      <div className="flex max-w-[470px] flex-col gap-[10px] pt-[12px]">
        <div className="h-[34px] w-4/5 rounded bg-[#f2f2f2]" />
        <div className="h-[18px] w-2/5 rounded bg-[#f2f2f2]" />
        <div className="h-[18px] w-1/2 rounded bg-[#f2f2f2]" />
      </div>
    </div>
  );
}
