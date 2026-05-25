import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get("email");

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("id, interests")
      .eq("email", email)
      .single();

    if (error || !user) {
      return NextResponse.json({ interests: [] }, { status: 200 });
    }

    return NextResponse.json({
      id: user.id,
      interests: user.interests || [],
    });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, interests } = body;

    if (!email || !interests || !Array.isArray(interests)) {
      return NextResponse.json(
        { error: "Email and interests are required" },
        { status: 400 },
      );
    }

    const { data: user, error: fetchError } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .single();

    if (fetchError || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("users")
      .update({ interests })
      .eq("id", user.id)
      .select();

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      user: data?.[0],
    });
  } catch (err) {
    console.error("Error updating user profile:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
