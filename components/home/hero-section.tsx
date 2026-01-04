import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="min-h-[calc(100vh-5rem)] flex flex-col justify-center items-center relative overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />

      <div className="relative z-10 px-6 flex flex-col items-center">
        {/* Small accent line */}
        <div className="w-16 h-px bg-primary/60 mb-10" />

        <h1 className="text-5xl sm:text-6xl lg:text-8xl text-center font-['Playfair_Display'] tracking-tight leading-[1.05] mb-8">
          Run. Ride.
          <br />
          <span className="text-primary">Capture</span> Your City.
        </h1>

        <p className="text-muted-foreground text-center text-lg sm:text-xl max-w-lg leading-relaxed mb-12">
          Start from a point, run or ride your loop, and claim the area you
          cover on the map. Compete daily with runners and cyclists around you.
        </p>

        <div className="flex gap-4 mb-20">
          <Button className="text-xs uppercase tracking-wider rounded-md px-6 py-3 h-auto" variant="authPrimary" size="auth">
            Get Started
          </Button>
          <Button className="text-xs uppercase tracking-wider rounded-md px-6 py-3 h-auto" variant="authOutline" size="auth">
            Learn More
          </Button>
        </div>

        {/* Stats row */}
        <div className="flex gap-12 sm:gap-20">
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl font-['Playfair_Display'] text-foreground">12K+</span>
            <span className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Runners</span>
          </div>
          <div className="w-px h-12 bg-border" />
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl font-['Playfair_Display'] text-foreground">48K</span>
            <span className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Loops</span>
          </div>
          <div className="w-px h-12 bg-border" />
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl font-['Playfair_Display'] text-foreground">200+</span>
            <span className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Cities</span>
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-background to-transparent" />
    </section>
  );
}
