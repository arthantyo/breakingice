import NextAuth from "next-auth";
import LinkedInProvider from "next-auth/providers/linkedin";

const handler = NextAuth({
  providers: [
    LinkedInProvider({
      clientId: process.env.LINKEDIN_CLIENT_ID || "",
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET || "",
      authorization: { params: { scope: "r_liteprofile r_emailaddress" } },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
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
        // LinkedIn returns localizedFirstName / localizedLastName in some responses
        const name = p.localizedFirstName
          ? `${p.localizedFirstName} ${p.localizedLastName || ""}`.trim()
          : p.name || session.user?.name;
        session.user = {
          ...session.user,
          name,
        } as any;
      }
      return session;
    },
  },
});

export { handler as GET, handler as POST };
