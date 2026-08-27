import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { pluralize, SITE_NAME } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A Torq profile";

/** Social preview for a profile: name, bio, and the headline counts. */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  const profile = await prisma.user.findUnique({
    where: { username },
    select: {
      username: true,
      bio: true,
      location: true,
      avatarUrl: true,
      _count: { select: { posts: true, followers: true } },
      cars: { select: { make: true, model: true, year: true }, take: 1, orderBy: { createdAt: "desc" } },
    },
  });

  const topCar = profile?.cars[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08090a",
          color: "#f7f6f4",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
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

        <div style={{ display: "flex", alignItems: "center" }}>
          {profile?.avatarUrl ? (
            // next/image can't be used here — satori renders raw elements only.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              width={160}
              height={160}
              style={{ width: 160, height: 160, borderRadius: 80, objectFit: "cover" }}
              alt=""
            />
          ) : (
            <div
              style={{
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: "#17191c",
                display: "flex",
              }}
            />
          )}
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 40 }}>
            <div style={{ display: "flex", fontSize: 68, fontWeight: 700, letterSpacing: -2 }}>
              @{profile?.username ?? username}
            </div>
            {topCar ? (
              <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: "#8e9198" }}>
                {topCar.year} {topCar.make} {topCar.model}
              </div>
            ) : profile?.location ? (
              <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: "#8e9198" }}>
                {profile.location}
              </div>
            ) : null}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 1, backgroundColor: "#34373d", marginBottom: 28 }} />
          <div style={{ display: "flex", fontSize: 28, color: "#8e9198" }}>
            {pluralize(profile?._count.posts ?? 0, "post")} ·{" "}
            {pluralize(profile?._count.followers ?? 0, "follower")}
          </div>
        </div>
      </div>
    ),
    size
  );
}
