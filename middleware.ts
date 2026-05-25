import { withAuth } from "next-auth/middleware";

export const middleware = withAuth(
  function middleware(req) {
    // Middleware runs if auth is successful
    return;
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  },
);

export const config = {
  matcher: ["/lobby/:path*", "/room/:path*"],
};
