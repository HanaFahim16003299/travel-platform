export function HotelPhoto({src,name}: {src:string;name:string}) {
  // Hotel uploads are dynamic URLs served by the existing backend proxy.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} loading="lazy" className="h-48 w-full rounded-card object-cover"/>;
}
