import Image from 'next/image';

export default function Loading() {
  return (
    <div className="min-h-[70svh] flex items-center justify-center bg-[#F3F6FA]">
      <Image
        src="/logo.png"
        alt="XpressDataGH"
        width={220}
        height={60}
        className="h-14 w-auto object-contain animate-pulse"
        priority
      />
    </div>
  );
}