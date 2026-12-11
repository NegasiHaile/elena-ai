import { redirect } from "next/navigation";
import { SERVICES, DEFAULT_SERVICE } from "@/constants/services";

/** The home page is the default evaluation page. */
export default function Home() {
  redirect(SERVICES[DEFAULT_SERVICE].href);
}
