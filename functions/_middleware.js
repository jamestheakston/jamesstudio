export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  // Toggle maintenance mode here
  const MAINTENANCE_MODE = false;

  // Allow favicon requests even during maintenance
  if (url.pathname.includes('favicon')) {
    return context.next();
  }

  // If maintenance mode is enabled, show maintenance page
  if (MAINTENANCE_MODE) {
    const maintenancePage = `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>James Studio — Back Soon</title>
    <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=2">
    <meta name="robots" content="noindex, follow">

    <!-- Tailwind CSS for high-fidelity styling -->
    <script src="https://cdn.tailwindcss.com"></script>

    <!-- Google Fonts: Syne (geometric header) & Space Grotesk (modern body) -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600&family=Syne:wght@700;800&display=swap" rel="stylesheet">

    <style>
        body {
            font-family: 'Space Grotesk', sans-serif;
            background-color: #FAF9F6; /* Premium soft off-white background */
            color: #1A1A1A;
            user-select: text;
            -webkit-user-select: text;
        }
        h1, h2, h3, .geometric-font {
            font-family: 'Syne', sans-serif;
            letter-spacing: -0.03em;
        }
        /* Custom scrollbar matching the minimal layout */
        ::-webkit-scrollbar {
            width: 6px;
        }
        ::-webkit-scrollbar-track {
            background: #FAF9F6;
        }
        ::-webkit-scrollbar-thumb {
            background: #1A1A1A;
            border-radius: 3px;
        }

        /* Subtle entrance animation */
        @keyframes fadeUp {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        .animate-fade-up {
            opacity: 0;
            animation: fadeUp 0.6s ease-out forwards;
        }
        .delay-100 { animation-delay: 0.1s; }
        .delay-200 { animation-delay: 0.2s; }
        .delay-300 { animation-delay: 0.3s; }
    </style>
</head>
<body class="antialiased selection:bg-[#1A1A1A] selection:text-[#FAF9F6] min-h-screen flex flex-col justify-between">

    <!-- Minimal Top Navigation -->
    <nav class="sticky top-0 z-50 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#1A1A1A]/10 px-6 py-4 md:px-12 flex justify-between items-center">
        <a href="#" class="geometric-font text-xl md:text-2xl font-extrabold tracking-tighter flex items-center gap-2">
            JAMES<span class="text-xs bg-[#1A1A1A] text-[#FAF9F6] px-2 py-0.5 rounded-full uppercase tracking-widest">Studio</span>
        </a>
    </nav>

    <!-- Main Hero / Back Soon Content -->
    <main class="flex-grow flex items-center justify-center px-6 py-20 text-center">
        <div class="max-w-3xl mx-auto space-y-6 w-full">
            <p class="animate-fade-up text-xs uppercase font-bold tracking-widest text-neutral-400">
                Maintenance
            </p>

            <h1 class="animate-fade-up delay-100 text-5xl sm:text-7xl md:text-8xl font-extrabold tracking-tight leading-[0.9] text-[#1A1A1A]">
                WE'LL BE BACK SOON.
            </h1>

            <p class="animate-fade-up delay-200 text-base md:text-lg text-neutral-600 max-w-md mx-auto leading-relaxed">
                We're currently making a few updates to the <span class="font-semibold text-black">James Studio</span> website. Need to reach us in the meantime?
            </p>

            <!-- Horizontal Action Cards -->
            <div class="animate-fade-up delay-300 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 text-left">
                <!-- Email Card -->
                <a href="https://admin.jamesstudio.uk/mail?subject=Reaching+out+directly+%E2%80%94+your+site+was+under+maintenance&to=hello%40jamesstudio.uk&warn=true"
                   class="group bg-white border border-[#1A1A1A]/10 rounded-2xl p-6 hover:border-[#1A1A1A] transition-all duration-300 hover:shadow-sm flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between mb-4">
                            <div class="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center">
                                <svg class="w-4 h-4 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                                </svg>
                            </div>
                            <svg class="w-4 h-4 text-neutral-400 group-hover:text-[#1A1A1A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 17L17 7M7 7h10v10"></path>
                            </svg>
                        </div>
                        <h2 class="text-base font-bold text-[#1A1A1A]">Email Us</h2>
                        <p class="text-xs text-neutral-500 mt-1">hello@jamesstudio.uk</p>
                    </div>
                </a>

                <!-- Client Portal Card -->
                <a href="https://client.jamesstudio.uk"
                   class="group bg-white border border-[#1A1A1A]/10 rounded-2xl p-6 hover:border-[#1A1A1A] transition-all duration-300 hover:shadow-sm flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between mb-4">
                            <div class="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center">
                                <svg class="w-4 h-4 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                                </svg>
                            </div>
                            <svg class="w-4 h-4 text-neutral-400 group-hover:text-[#1A1A1A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 17L17 7M7 7h10v10"></path>
                            </svg>
                        </div>
                        <h2 class="text-base font-bold text-[#1A1A1A]">Client Portal</h2>
                        <p class="text-xs text-neutral-500 mt-1">client.jamesstudio.uk</p>
                    </div>
                </a>

                <!-- Admin Card -->
                <a href="https://admin.jamesstudio.uk"
                   class="group bg-white border border-[#1A1A1A]/10 rounded-2xl p-6 hover:border-[#1A1A1A] transition-all duration-300 hover:shadow-sm flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between mb-4">
                            <div class="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center">
                                <svg class="w-4 h-4 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                                </svg>
                            </div>
                            <svg class="w-4 h-4 text-neutral-400 group-hover:text-[#1A1A1A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 17L17 7M7 7h10v10"></path>
                            </svg>
                        </div>
                        <h2 class="text-base font-bold text-[#1A1A1A]">Admin</h2>
                        <p class="text-xs text-neutral-500 mt-1">admin.jamesstudio.uk</p>
                    </div>
                </a>
            </div>
        </div>
    </main>

    <!-- Minimal Footer -->
    <footer class="border-t border-[#1A1A1A]/10 py-6 px-6 md:px-12 bg-white">
        <div class="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
            <p class="text-xs text-neutral-400">
                &copy; <span id="year">2026</span> James Studio UK &middot; Manchester
            </p>
            <div class="flex items-center gap-5 text-xs text-neutral-500 font-medium">
                <a href="https://github.com/jamesstudiowebdev" target="_blank" rel="noopener noreferrer" class="hover:text-black transition-colors">GitHub</a>
                <a href="https://www.instagram.com/jamesstudiowebdev" target="_blank" rel="noopener noreferrer" class="hover:text-black transition-colors">Instagram</a>
                <a href="https://www.tiktok.com/@jamesstudiowebdev" target="_blank" rel="noopener noreferrer" class="hover:text-black transition-colors">TikTok</a>
            </div>
        </div>
    </footer>

    <script>
        // Set current copyright year
        document.getElementById('year').textContent = new Date().getFullYear();
    </script>
</body>
</html>`;

    return new Response(maintenancePage, {
      status: 503,
      headers: {
        'Content-Type': 'text/html;charset=UTF-8',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Retry-After': '3600',
      },
    });
  }

  // If maintenance mode is disabled, proceed normally
  return context.next();
}
