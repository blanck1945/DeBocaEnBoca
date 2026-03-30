// Type declarations that map next/* to vinext shims for TypeScript
// Vite/vinext handles the actual runtime resolution via its own aliases

declare module "next" {
  export type { Metadata, Viewport } from "vinext/shims/metadata";
}

declare module "next/link" {
  import type { LinkProps } from "vinext/shims/link";
  import type { AnchorHTMLAttributes } from "react";
  const Link: React.FC<LinkProps & AnchorHTMLAttributes<HTMLAnchorElement>>;
  export default Link;
}

declare module "next/navigation" {
  export {
    useRouter,
    usePathname,
    useSearchParams,
    useParams,
    redirect,
    notFound,
  } from "vinext/shims/navigation";
}

declare module "next/server" {
  export { NextRequest, NextResponse } from "vinext/shims/server";
}

declare module "next/headers" {
  export { headers, cookies } from "vinext/shims/headers";
}

declare module "next/image" {
  const Image: React.FC<React.ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string; width?: number; height?: number; fill?: boolean; priority?: boolean }>;
  export default Image;
}

declare module "next/cache" {
  export { revalidatePath, revalidateTag, unstable_cache } from "vinext/shims/cache";
}
