import { NextRequest, NextResponse } from "next/server";
import { requireStaffUser } from "@/lib/supabase/adminAuth";

export async function PATCH(req: NextRequest) {
  const auth = await requireStaffUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { isOpen, chalkboardTitle, chalkboardSubtitle, nowPlayingTrack } =
      (await req.json()) as {
        isOpen?: boolean;
        chalkboardTitle?: string;
        chalkboardSubtitle?: string;
        nowPlayingTrack?: string;
      };

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof isOpen === "boolean") updates.is_open = isOpen;
    if (typeof chalkboardTitle === "string") {
      updates.chalkboard_title = chalkboardTitle.trim();
    }
    if (typeof chalkboardSubtitle === "string") {
      updates.chalkboard_subtitle = chalkboardSubtitle.trim();
    }
    if (typeof nowPlayingTrack === "string") {
      updates.now_playing_track = nowPlayingTrack.trim();
    }

    const { data, error } = await auth.adminClient
      .from("cafe_config")
      .update(updates)
      .eq("id", 1)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ config: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update cafe config.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
