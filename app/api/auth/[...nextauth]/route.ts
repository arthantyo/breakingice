import NextAuth from "next-auth";
import { OAuthConfig } from "next-auth/providers/oauth";
import { supabase } from "@/lib/supabase";

interface LinkedInProfile extends Record<string, any> {
  sub: string;
  name: string;
  email: string;
  picture?: string;
}

const LinkedinProvider = (
  config: Partial<OAuthConfig<LinkedInProfile>>,
): OAuthConfig<LinkedInProfile> => ({
  id: "linkedin",
  name: "LinkedIn",
  type: "oauth",
  client: { token_endpoint_auth_method: "client_secret_post" },
  issuer: "https://www.linkedin.com",
  profile: (profile) => ({
    id: profile.sub,
    name: profile.name,
    email: profile.email || "",
    image: profile.picture,
  }),
  wellKnown: "https://www.linkedin.com/oauth/.well-known/openid-configuration",
  authorization: {
    params: {
      scope: "openid profile email",
    },
  },
  ...config,
});

const handler = NextAuth({
  providers: [
    LinkedinProvider({
      clientId: process.env.LINKEDIN_CLIENT_ID || "",
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET || "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/",
    error: "/",
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      // Redirect to /lobby after successful sign-in
      if (url.startsWith(baseUrl)) {
        return `${baseUrl}/lobby`;
      }
      return baseUrl + "/lobby";
    },
    async signIn({ profile }) {
      try {
        if (profile) {
          console.log(profile);
          const { sub, name, email, picture } = profile as any;
          // Upsert user in Supabase
          await supabase
            .from("users")
            .upsert(
              {
                linkedin_id: sub,
                email: email || "",
                name,
                image: picture,
              },
              { onConflict: "linkedin_id" },
            )
            .throwOnError();
        }
        return true;
      } catch (error) {
        console.error("Error saving user to Supabase:", error);
        return true; // Allow sign-in even if Supabase save fails
      }
    },
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      if (profile) {
        token.profile = profile as any;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && (token as any).profile) {
        const p = (token as any).profile;
        session.user = {
          ...session.user,
          name: p.name || session.user?.name,
        } as any;
      }
      
      // Fetch user ID from Supabase and add to session
      if (session.user?.email) {
        const { data: user } = await supabase
          .from("users")
          .select("id")
          .eq("email", session.user.email)
          .single();
        
        if (user) {
          (session.user as any).id = user.id;
        }
      }
      
      return session;
    },
  },
});

export { handler as GET, handler as POST };
