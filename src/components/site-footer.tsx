import { BookOpen, Info } from "lucide-react";
import { APP_NAME, APP_REPO_URL, APP_TAGLINE } from "@/constants/app";
import Link from "next/link";
import { GitHubMark } from "./github-mark";

/** Site-wide footer: the name, the About page, the evaluation guide and a link to the source code on GitHub. */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 text-sm sm:px-6 lg:px-12">
        <p>
          <span className="text-foreground font-medium">{APP_NAME}</span> ·{" "}
          {APP_TAGLINE}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            href="/about"
            className="hover:text-foreground inline-flex items-center gap-2 transition-colors"
          >
            <Info className="size-4" />
            About
          </Link>
          <Link
            href="/guide"
            className="hover:text-foreground inline-flex items-center gap-2 transition-colors"
          >
            <BookOpen className="size-4" />
            How to evaluate
          </Link>
          <a
            href={APP_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground inline-flex items-center gap-2 transition-colors"
          >
            <GitHubMark className="size-4" />
            Source code on GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
