import Link from "next/link";
import { BrandMessage, brandActionClass } from "@/components/brand-message";

export default function NotFound() {
  return (
    <BrandMessage
      title="This page isn’t here"
      action={
        <Link href="/" className={brandActionClass}>
          Go to the homepage
        </Link>
      }
    >
      The address may have changed. If you’re looking for a wedding invitation,
      open the link the couple sent you.
    </BrandMessage>
  );
}
