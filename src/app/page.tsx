'use client';

import Link from 'next/link';
import { Shield, Users, HardHat, Flame, Volume2, MapPin, AlertCircle, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col justify-between selection:bg-orange-500 selection:text-white relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-orange-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-red-600/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-zinc-900 bg-zinc-950/70 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-orange-600 to-red-500 flex items-center justify-center shadow-lg shadow-orange-600/20">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
                SharmShield <span className="text-orange-500 font-normal text-sm">शर्मशील्ड</span>
              </span>
            </div>
          </div>
          <div className="text-zinc-500 text-xs sm:text-sm font-medium">
            Next-Gen Labor Heat Safety System
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 flex flex-col justify-center gap-16 z-10">
        <div className="text-center max-w-3xl mx-auto flex flex-col gap-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-orange-500/30 bg-orange-500/5 text-orange-400 text-xs font-semibold uppercase tracking-wider mx-auto"
          >
            <Flame className="h-3.5 w-3.5 animate-pulse" /> Beat the Extreme Heat
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-6xl font-extrabold tracking-tight"
          >
            Protecting Workers from{' '}
            <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-red-500 bg-clip-text text-transparent">
              Extreme Heat Risk
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-zinc-400 text-base sm:text-xl leading-relaxed"
          >
            An AI-driven environment monitoring system that calculates physiological heat stress (WBGT), broadcasts voice-first Hinglish safety alerts, crowdsources shaded resting zones, and syncs live to a Contractor Dashboard.
          </motion.p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto w-full">
          {/* Card 1: Worker App */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            whileHover={{ scale: 1.02 }}
            className="group relative rounded-3xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm flex flex-col justify-between hover:border-orange-500/50 hover:bg-zinc-900/70 transition-all duration-300 shadow-xl"
          >
            <div className="absolute top-0 right-0 p-8 text-orange-500/10 group-hover:text-orange-500/20 transition-colors">
              <HardHat className="h-24 w-24" />
            </div>
            
            <div className="flex flex-col gap-6 relative z-10">
              <div className="h-14 w-14 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 group-hover:scale-110 transition-transform">
                <HardHat className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-zinc-100">
                  Worker Interface
                  <span className="text-sm font-normal text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-md">Mobile App</span>
                </h2>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Mobile-responsive dashboard featuring background weather polling, voice-first Hinglish audio alerts, shade & water map navigation, and hands-free voice SOS activation.
                </p>
              </div>
            </div>

            <div className="mt-8 relative z-10">
              <Link href="/worker">
                <span className="block w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 font-bold text-white text-center transition-all cursor-pointer shadow-lg shadow-orange-600/20 group-hover:shadow-orange-600/30">
                  Open Worker Mobile App
                </span>
              </Link>
            </div>
          </motion.div>

          {/* Card 2: Contractor Dashboard */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            whileHover={{ scale: 1.02 }}
            className="group relative rounded-3xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm flex flex-col justify-between hover:border-red-500/50 hover:bg-zinc-900/70 transition-all duration-300 shadow-xl"
          >
            <div className="absolute top-0 right-0 p-8 text-red-500/10 group-hover:text-red-500/20 transition-colors">
              <Users className="h-24 w-24" />
            </div>

            <div className="flex flex-col gap-6 relative z-10">
              <div className="h-14 w-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 group-hover:scale-110 transition-transform">
                <Users className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-zinc-100">
                  Contractor / NGO Dashboard
                  <span className="text-sm font-normal text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-md">Desktop</span>
                </h2>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Real-time monitoring panel displaying worker positions, heat risk indices, live SOS alarms, automated AI shift planning alerts, and downloadable compliance evidence reports.
                </p>
              </div>
            </div>

            <div className="mt-8 relative z-10">
              <Link href="/dashboard">
                <span className="block w-full py-4 px-6 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600 font-bold text-white text-center transition-all cursor-pointer">
                  Open Contractor Dashboard
                </span>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Feature Grid */}
        <div className="border-t border-zinc-900 pt-16">
          <h3 className="text-center text-zinc-400 font-medium mb-12 uppercase tracking-widest text-xs">System Capabilities</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex flex-col gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400">
                <Flame className="h-5 w-5" />
              </div>
              <h4 className="font-semibold text-zinc-200">Scientific Heat Math</h4>
              <p className="text-zinc-500 text-xs leading-relaxed">
                Calculates environmental humidity + temperature metrics to estimate true Wet Bulb Globe Temperature (WBGT) and body stress.
              </p>
            </div>
            
            <div className="flex flex-col gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400">
                <Volume2 className="h-5 w-5" />
              </div>
              <h4 className="font-semibold text-zinc-200">Voice-First Hinglish TTS</h4>
              <p className="text-zinc-500 text-xs leading-relaxed">
                Leverages browser Text-To-Speech to announce danger warnings and guidance in local dialect to ensure accessibility.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400">
                <MapPin className="h-5 w-5" />
              </div>
              <h4 className="font-semibold text-zinc-200">Safe Resting Shade Maps</h4>
              <p className="text-zinc-500 text-xs leading-relaxed">
                Aggregates locations of cooling centers, metro gates, tree shadows, and NGO camps within a 500m worker radius.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400">
                <FileText className="h-5 w-5" />
              </div>
              <h4 className="font-semibold text-zinc-200">Compliance Safety Reports</h4>
              <p className="text-zinc-500 text-xs leading-relaxed">
                Generates audit-ready PDF reports with temperature graphs to legally demonstrate NDMA safety compliance.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-8 px-6 text-center text-zinc-600 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 SharmShield. Protect Labor. Save Lives.</p>
          <div className="flex gap-4">
            <span className="hover:text-zinc-400 cursor-pointer">NDMA Guidelines</span>
            <span>•</span>
            <span className="hover:text-zinc-400 cursor-pointer">Labor Welfare Act</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
