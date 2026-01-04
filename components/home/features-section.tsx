const features = [
  {
    number: "01",
    title: "Draw Your Territory",
    description:
      "Complete a loop and watch your route transform into claimed territory on the map. The bigger the loop, the more you own.",
  },
  {
    number: "02",
    title: "Daily Competitions",
    description:
      "Compete with runners and cyclists in your area. Leaderboards reset daily, giving everyone a fresh chance to dominate.",
  },
  {
    number: "03",
    title: "Track Progress",
    description:
      "See your captured areas grow over time. Build streaks, unlock achievements, and watch your city fill with your colors.",
  },
];

export function FeaturesSection() {
  return (
    <section className="px-6 relative pb-8">
      {/* Section header */}
      <div className="max-w-5xl mx-auto mb-20">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-px bg-primary/60" />
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            How it works
          </span>
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-['Playfair_Display'] tracking-tight leading-[1.1] max-w-xl">
          Claim the streets you <span className="text-primary">conquer</span>
        </h2>
      </div>

      {/* Features grid */}
      <div className="max-w-5xl mx-auto">
        <div className="grid md:grid-cols-3 gap-12 md:gap-8">
          {features.map((feature) => (
            <div key={feature.number} className="group">
              <span className="text-5xl font-['Playfair_Display'] text-border group-hover:text-primary/30 transition-colors duration-300">
                {feature.number}
              </span>
              <h3 className="text-xl font-medium mt-4 mb-3 tracking-tight">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Decorative element */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-px h-64 bg-linear-to-b from-transparent via-border to-transparent hidden lg:block" />
    </section>
  );
}

