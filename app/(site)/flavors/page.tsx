import { redirect } from "next/navigation";

/** The flavor list now lives on the About page, under "What I make". Old links land there. */
export default function FlavorIndexPage() {
  redirect("/story#what-i-make");
}
