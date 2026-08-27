import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { pluralize, SITE_NAME } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A build on Torq";

/**
 * Social preview for a post: the build photo bled to the left, editorial
 * caption block on the right. Only flexbox and a subset of CSS work here
 * (satori), so everything is explicit — no grid, no shorthand gaps.
 */
export default async function Image({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      caption: true,
      imageUrls: true,
      user: { select: { username: true } },
      car: { select: { make: true, model: true, year: true } },
      repostOf: {
        select: { imageUrls: true, car: { select: { make: true, model: true, year: true } } },
      },
      _count: { select: { likes: true, comments: true } },
    },
  });

  const heroImage = post?.imageUrls[0] ?? post?.repostOf?.imageUrls[0] ?? null;
  const car = post?.car ?? post?.repostOf?.car ?? null;
  const headline = car ? `${car.year} ${car.make} ${car.model}` : (post?.caption ?? SITE_NAME);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#08090a",
          color: "#f7f6f4",
          fontFamily: "sans-serif",
        }}
      >
        {heroImage ? (
          // next/image can't be used here — satori renders raw elements only.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroImage}
            width={630}
            height={630}
            style={{ width: 630, height: 630, objectFit: "cover" }}
            alt=""
          />
        ) : (
          <div style={{ width: 630, height: 630, display: "flex", backgroundColor: "#17191c" }} />
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 56,
            width: 570,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: 20,
                letterSpacing: 6,
                color: "#ff4b29",
                textTransform: "uppercase",
              }}
            >
              {SITE_NAME}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 32,
                fontSize: headline.length > 40 ? 48 : 62,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: -2,
              }}
            >
              {headline.slice(0, 90)}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", height: 1, backgroundColor: "#34373d", marginBottom: 24 }} />
            <div style={{ display: "flex", fontSize: 28, color: "#f7f6f4" }}>
              @{post?.user.username ?? "torq"}
            </div>
            <div style={{ display: "flex", marginTop: 12, fontSize: 22, color: "#8e9198" }}>
              {pluralize(post?._count.likes ?? 0, "like")} ·{" "}
              {pluralize(post?._count.comments ?? 0, "comment")}
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
