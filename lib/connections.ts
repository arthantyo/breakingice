import { supabase } from "@/lib/supabase";

export async function recordConnection(
  user1Email: string,
  user2Email: string,
  user1Name: string,
  user2Name: string,
  roomId: string,
  status: "accepted" | "rejected" = "accepted",
  user1LinkedIn?: string,
  user2LinkedIn?: string,
) {
  try {
    // Get user IDs from emails
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("id, email")
      .in("email", [user1Email, user2Email]);

    if (usersError || !users || users.length < 2) {
      console.error(
        "Failed to fetch users:",
        usersError?.message || usersError,
      );
      return null;
    }

    const user1 = users.find((u) => u.email === user1Email);
    const user2 = users.find((u) => u.email === user2Email);

    if (!user1 || !user2) {
      console.error("One or both users not found");
      return null;
    }

    // Record the connection
    const { data, error } = await supabase
      .from("connection_history")
      .insert({
        user1_id: user1.id,
        user2_id: user2.id,
        user1_name: user1LinkedIn || user1Name,
        user2_name: user2LinkedIn || user2Name,
        room_id: roomId,
        status,
        accepted_at: status === "accepted" ? new Date() : null,
      })
      .select()
      .single();

    if (error) {
      console.error("Error recording connection:", error);
      return null;
    }

    return data;
  } catch (err) {
    console.error("Unexpected error recording connection:", err);
    return null;
  }
}

export async function getUserConnections(userEmail: string) {
  try {
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id")
      .eq("email", userEmail)
      .single();

    if (userError || !user) {
      console.error("User not found:", userError);
      return [];
    }

    const { data: connections, error } = await supabase
      .from("connection_history")
      .select("*")
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      .eq("status", "accepted")
      .order("accepted_at", { ascending: false });

    if (error) {
      console.error("Error fetching connections:", error);
      return [];
    }

    return connections || [];
  } catch (err) {
    console.error("Unexpected error fetching connections:", err);
    return [];
  }
}
