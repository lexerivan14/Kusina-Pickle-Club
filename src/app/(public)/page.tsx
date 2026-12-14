import Link from "next/link";
import { buttonClass, ghostButtonClass, mutedClass } from "@/components/ui";

export default function Home() {
  return (
    <div className="flex flex-col gap-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Kusina Pickle Club</h1>
      <p className={mutedClass}>Court rentals and Open Play sessions.</p>
      <div className="flex gap-3">
        <Link href="/venues" className={buttonClass}>
          Book a court
        </Link>
        <Link href="/open-play" className={ghostButtonClass}>
          Join Open Play
        </Link>
      </div>
    </div>
  );
}
