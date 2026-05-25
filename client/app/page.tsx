"use client";
import { Logo } from "@/components/Logo";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { data: session } = useSession();
  const router = useRouter();

  useEffect(() => {
    // Redirect to lobby if already authenticated
    if (session?.user) {
      router.push("/lobby");
    }
  }, [session, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-10 font-sans dark:bg-black">
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-out forwards;
        }

        .animate-slide-in-left {
          animation: slideInLeft 0.6s ease-out forwards;
        }

        .animate-delay-1 {
          animation-delay: 0.1s;
        }

        .animate-delay-2 {
          animation-delay: 0.2s;
        }

        .animate-delay-3 {
          animation-delay: 0.3s;
        }

        .animate-delay-4 {
          animation-delay: 0.4s;
        }

        .testimonial-card {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .testimonial-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 40px rgba(59, 130, 246, 0.15);
        }

        .testimonial-card:hover {
          border-color: rgb(59, 130, 246);
        }

        .dark .testimonial-card:hover {
          border-color: rgb(96, 165, 250);
          box-shadow: 0 20px 40px rgba(59, 130, 246, 0.25);
        }
      `}</style>

      <main className="flex w-full max-w-6xl flex-col items-center gap-10 sm:gap-12">
        {/* Hero Section */}
        <div className="flex flex-col items-center gap-6 text-center animate-fade-in-up">
          <Logo />

          <p className="max-w-2xl text-black/70 dark:text-white/70 sm:text-xl md:text-xl">
            An online speed networking platform for professionals
          </p>

          <div className="mt-2">
            <button
              onClick={() => signIn("linkedin")}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-blue-600 px-6 py-4 text-base font-medium text-white transition-colors duration-300 hover:bg-blue-700 sm:text-lg"
            >
              <svg
                className="h-5 w-5 sm:h-6 sm:w-6"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C0 .774 23.2 0 22.222 0h.003z" />
              </svg>
              Start networking
            </button>
          </div>
        </div>

        {/* Testimonials */}
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Left Column */}
          <div className="space-y-4">
            <div className="testimonial-card animate-fade-in-up animate-delay-1 rounded-2xl border border-black/10 bg-black/[0.03] p-5 backdrop-blur dark:border-white/10 dark:bg-white/10">
              <div className="mb-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-black/10 dark:bg-white/20" />
                <div className="space-y-1">
                  <div className="h-3 w-20 rounded bg-black/20 dark:bg-white/30" />
                  <div className="h-2 w-16 rounded bg-black/10 dark:bg-white/20" />
                </div>
              </div>
              <p className="text-sm text-black/60 dark:text-white/60">
                "Great conversation about AI startups!"
              </p>
            </div>

            <div className="testimonial-card animate-fade-in-up animate-delay-3 rounded-2xl border border-black/10 bg-black/[0.03] p-5 backdrop-blur dark:border-white/10 dark:bg-white/10">
              <div className="mb-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-500/30" />
                <div className="space-y-1">
                  <div className="h-3 w-24 rounded bg-black/20 dark:bg-white/30" />
                  <div className="h-2 w-14 rounded bg-black/10 dark:bg-white/20" />
                </div>
              </div>
              <p className="text-sm text-black/60 dark:text-white/60">
                "Found my co-founder here!"
              </p>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4 sm:pt-6">
            <div className="testimonial-card animate-fade-in-up animate-delay-2 rounded-2xl border border-black/10 bg-black/[0.03] p-5 backdrop-blur dark:border-white/10 dark:bg-white/10">
              <div className="mb-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-500/30" />
                <div className="space-y-1">
                  <div className="h-3 w-20 rounded bg-black/20 dark:bg-white/30" />
                  <div className="h-2 w-20 rounded bg-black/10 dark:bg-white/20" />
                </div>
              </div>
              <p className="text-sm text-black/60 dark:text-white/60">
                "10 new connections this week"
              </p>
            </div>

            <div className="testimonial-card animate-fade-in-up animate-delay-4 rounded-2xl border border-black/10 bg-black/[0.03] p-5 backdrop-blur dark:border-white/10 dark:bg-white/10">
              <div className="mb-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-purple-500/30" />
                <div className="space-y-1">
                  <div className="h-3 w-20 rounded bg-black/20 dark:bg-white/30" />
                  <div className="h-2 w-20 rounded bg-black/10 dark:bg-white/20" />
                </div>
              </div>
              <p className="text-sm text-black/60 dark:text-white/60">
                "Found my client here!"
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
