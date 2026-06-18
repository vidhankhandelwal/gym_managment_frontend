import Link from "next/link";
import { Dumbbell, Zap, Users, Clock, ChevronRight, Star } from "lucide-react";

const features = [
  { icon: Dumbbell, title: "Modern Equipment", desc: "500+ machines and free weights for every fitness level." },
  { icon: Zap, title: "Personal Training", desc: "Certified trainers crafting plans tailored just for you." },
  { icon: Users, title: "Group Classes", desc: "HIIT, Yoga, Spin, Zumba — 40+ classes every week." },
  { icon: Clock, title: "Open 24/7", desc: "Train on your schedule — we never close." },
];

const plans = [
  { name: "Starter", price: "₹799", period: "/mo", perks: ["Access to gym floor", "2 group classes/week", "Locker room access"] },
  { name: "Pro", price: "₹1,499", period: "/mo", perks: ["Unlimited classes", "1 PT session/mo", "Sauna & pool access", "Nutrition guide"], highlight: true },
  { name: "Elite", price: "₹2,999", period: "/mo", perks: ["Everything in Pro", "4 PT sessions/mo", "Body composition scans", "Priority booking"] },
];

const testimonials = [
  { name: "Rohit Sharma", text: "Lost 18 kg in 5 months. The trainers here are genuinely invested in your progress.", rating: 5 },
  { name: "Priya Mehta", text: "Best gym in the city — clean, well-equipped, and the vibe is motivating every single day.", rating: 5 },
  { name: "Aditya Nair", text: "The 24/7 access is a game changer for my early-morning workouts.", rating: 4 },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans">

      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-gray-950/90 backdrop-blur border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell className="text-indigo-500" size={26} />
            <span className="text-xl font-bold tracking-tight">IronPeak</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#plans" className="hover:text-white transition-colors">Pricing</a>
            <a href="#testimonials" className="hover:text-white transition-colors">Reviews</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Join Now
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 via-gray-950 to-gray-950 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-6 py-32 flex flex-col items-center text-center">
          <span className="mb-4 inline-flex items-center gap-2 px-3 py-1 bg-indigo-600/20 border border-indigo-500/30 rounded-full text-indigo-400 text-xs font-medium">
            <Zap size={12} /> New batch starting July 1st
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight mb-6">
            Forge Your <br />
            <span className="text-indigo-500">Best Body</span>
          </h1>
          <p className="max-w-xl text-lg text-gray-400 mb-10">
            IronPeak is more than a gym — it&apos;s a community built around results. World-class equipment, elite coaching, and zero excuses.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/register"
              className="flex items-center gap-2 px-7 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold text-sm transition-colors"
            >
              Start Free Trial <ChevronRight size={16} />
            </Link>
            <a
              href="#plans"
              className="px-7 py-3 border border-gray-700 hover:border-gray-500 rounded-xl font-semibold text-sm text-gray-300 hover:text-white transition-colors"
            >
              View Plans
            </a>
          </div>
          <div className="mt-16 grid grid-cols-3 gap-10 text-center">
            {[["10K+", "Members"], ["50+", "Expert Trainers"], ["15 yrs", "In Business"]].map(([val, label]) => (
              <div key={label}>
                <p className="text-3xl font-bold text-indigo-400">{val}</p>
                <p className="text-sm text-gray-500 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-gray-900">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-4">Everything you need</h2>
          <p className="text-center text-gray-400 mb-14 max-w-lg mx-auto text-sm">
            Built for beginners and athletes alike — IronPeak has the tools to get you where you want to go.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-gray-800 rounded-2xl p-6 hover:bg-gray-750 transition-colors">
                <div className="w-11 h-11 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4">
                  <Icon className="text-indigo-400" size={22} />
                </div>
                <h3 className="font-semibold mb-2">{title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="plans" className="py-24 bg-gray-950">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-4">Simple pricing</h2>
          <p className="text-center text-gray-400 mb-14 max-w-lg mx-auto text-sm">
            No hidden fees. Cancel anytime. Pick the plan that fits your goals.
          </p>
          <div className="grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {plans.map(({ name, price, period, perks, highlight }) => (
              <div
                key={name}
                className={`rounded-2xl p-7 flex flex-col ${highlight
                    ? "bg-indigo-600 ring-2 ring-indigo-400 scale-105"
                    : "bg-gray-800"
                  }`}
              >
                {highlight && (
                  <span className="text-xs font-semibold bg-white/20 rounded-full px-3 py-1 self-start mb-4">
                    Most Popular
                  </span>
                )}
                <h3 className="font-bold text-lg mb-1">{name}</h3>
                <div className="flex items-end gap-1 mb-6">
                  <span className="text-4xl font-extrabold">{price}</span>
                  <span className={`text-sm pb-1 ${highlight ? "text-indigo-200" : "text-gray-400"}`}>{period}</span>
                </div>
                <ul className="space-y-2 flex-1 mb-8">
                  {perks.map((p) => (
                    <li key={p} className={`flex items-center gap-2 text-sm ${highlight ? "text-indigo-100" : "text-gray-300"}`}>
                      <ChevronRight size={14} className={highlight ? "text-white" : "text-indigo-500"} />
                      {p}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`block text-center py-2.5 rounded-xl text-sm font-semibold transition-colors ${highlight
                      ? "bg-white text-indigo-700 hover:bg-indigo-50"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white"
                    }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 bg-gray-900">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-14">What members say</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map(({ name, text, rating }) => (
              <div key={name} className="bg-gray-800 rounded-2xl p-6">
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: rating }).map((_, i) => (
                    <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-sm text-gray-300 leading-relaxed mb-4">&ldquo;{text}&rdquo;</p>
                <p className="text-sm font-semibold text-white">{name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-indigo-700">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-extrabold mb-4">Ready to start?</h2>
          <p className="text-indigo-200 mb-8 text-sm">
            Join thousands of members already crushing their goals at IronPeak.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="px-8 py-3 bg-white text-indigo-700 font-semibold rounded-xl text-sm hover:bg-indigo-50 transition-colors"
            >
              Create Free Account
            </Link>
            <Link
              href="/login"
              className="px-8 py-3 border border-indigo-400 text-white font-semibold rounded-xl text-sm hover:bg-indigo-600 transition-colors"
            >
              Login
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 border-t border-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <Dumbbell size={18} className="text-indigo-500" />
            <span className="font-semibold text-white">IronPeak</span>
          </div>
          <p>© {new Date().getFullYear()} IronPeak Fitness. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
