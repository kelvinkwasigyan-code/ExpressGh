import Image from 'next/image';

export default function Loading() {
  return (
    <div className="min-h-[70svh] flex flex-col items-center justify-center gap-4 bg-[#F3F6FA]">
      <div className="animate-splash-pulse">
        <Image
          src="/logo.png"
          alt="XpressDataGH"
          width={220}
          height={60}
          className="h-14 w-auto object-contain"
          priority
        />
      </div>
      <div className="w-32 h-1 rounded-full bg-slate-200/90 overflow-hidden">
        <div className="h-full w-1/3 rounded-full bg-[#1677FF] animate-vm-slide" />
      </div>
    </div>
  );
}