'use client';

import { useState, useEffect } from 'react';
import { X, AlertOctagon, HeartHandshake, PhoneCall, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SOSModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onTriggerSOS: () => void;
  onResolveSOS: () => void;
  workerName: string;
  workerLat: number;
  workerLng: number;
  status: 'safe' | 'high-risk' | 'sos';
}

export default function SOSModal({
  isOpen,
  onCancel,
  onTriggerSOS,
  onResolveSOS,
  workerName,
  workerLat,
  workerLng,
  status
}: SOSModalProps) {
  const [countdown, setCountdown] = useState(5);
  const [isCounting, setIsCounting] = useState(false);
  const [smsLogs, setSmsLogs] = useState<string[]>([]);

  // Start countdown on open if status is not already SOS
  useEffect(() => {
    if (isOpen && status !== 'sos') {
      setCountdown(5);
      setIsCounting(true);
      setSmsLogs([]);
    } else if (status === 'sos') {
      setIsCounting(false);
      simulateSMSDispatch();
    }
  }, [isOpen, status]);

  // Countdown timer
  useEffect(() => {
    if (!isCounting) return;
    if (countdown <= 0) {
      setIsCounting(false);
      onTriggerSOS();
      simulateSMSDispatch();
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, isCounting]);

  const simulateSMSDispatch = () => {
    const mapsLink = `https://www.google.com/maps?q=${workerLat},${workerLng}`;
    const timestamp = new Date().toLocaleTimeString();
    
    setSmsLogs([
      `[${timestamp}] Connecting to SMS gateway...`,
      `[${timestamp}] Twilio: Dispatching alerts to emergency contacts...`,
      `[${timestamp}] SMS Sent to Supervisor (+91 98765 43210): "EMERGENCY: Worker ${workerName} needs immediate assistance due to heat symptoms at location: ${mapsLink}"`,
      `[${timestamp}] SMS Sent to Site Contractor (+91 99999 88888): "EMERGENCY alert triggered at site B for ${workerName}. Live location sent."`,
      `[${timestamp}] Dispatch Success ✅`
    ]);
  };

  const handleManualTrigger = () => {
    setIsCounting(false);
    onTriggerSOS();
    simulateSMSDispatch();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl p-6 md:p-8 overflow-hidden shadow-2xl">
        
        {/* Glow indicator based on state */}
        <div className={`absolute top-0 left-0 right-0 h-2 ${isCounting ? 'bg-amber-500' : 'bg-red-600 animate-pulse'}`} />

        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${isCounting ? 'bg-amber-500/10 text-amber-500' : 'bg-red-500/10 text-red-500 animate-pulse'}`}>
              <AlertOctagon className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black tracking-tight text-white uppercase">
                {isCounting ? 'SOS Countdown' : 'Emergency SOS Mode'}
              </h2>
              <p className="text-xs text-zinc-500">SharmShield Emergency Protocol</p>
            </div>
          </div>
          {status !== 'sos' && (
            <button 
              onClick={onCancel}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Content Box */}
        <AnimatePresence mode="wait">
          {isCounting ? (
            <motion.div
              key="countdown"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center py-6 flex flex-col items-center gap-4"
            >
              <div className="text-zinc-400 text-sm font-medium">
                Sending emergency alerts to Contractor and Supervisor in:
              </div>
              <div className="relative h-32 w-32 rounded-full border-4 border-amber-500/20 flex items-center justify-center">
                <span className="text-5xl font-black text-amber-500">{countdown}s</span>
                <div className="absolute inset-0 rounded-full border-4 border-amber-500 border-t-transparent animate-spin" />
              </div>
              <p className="text-zinc-500 text-xs">
                Tap Cancel below if this was an accidental click.
              </p>
              
              <div className="flex gap-4 w-full mt-6">
                <button
                  onClick={onCancel}
                  className="flex-1 py-3 px-6 rounded-2xl bg-zinc-800 hover:bg-zinc-700 font-bold text-zinc-300 hover:text-white text-center transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleManualTrigger}
                  className="flex-1 py-3 px-6 rounded-2xl bg-red-600 hover:bg-red-500 font-bold text-white text-center transition-all cursor-pointer shadow-lg shadow-red-600/20"
                >
                  Send Immediately
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="sos-triggered"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-6"
            >
              {/* Emergency Warning */}
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-center pulse-sos">
                <p className="text-red-500 font-black text-lg md:text-xl uppercase tracking-wider mb-1">
                  🚨 Alerts Dispatched! 🚨
                </p>
                <p className="text-zinc-300 text-xs md:text-sm">
                  Help is on the way. Contractor and supervisors have been notified of your coordinates.
                </p>
              </div>

              {/* SMS Dispatch Logs */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 font-mono text-[10px] md:text-xs text-green-400 no-scrollbar max-h-36 overflow-y-auto">
                <span className="text-zinc-600 block border-b border-zinc-800 pb-1 mb-2 uppercase tracking-widest text-[9px]">Gateway Logs (Twilio API)</span>
                {smsLogs.map((log, index) => (
                  <p key={index} className="leading-5">{log}</p>
                ))}
              </div>

              {/* Offline First-Aid Steps */}
              <div>
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-orange-500" />
                  Primary Offline First-Aid Steps (प्राथमिक उपचार)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 p-3 rounded-2xl flex flex-col gap-1.5 transition-colors">
                    <span className="text-2xl">💦</span>
                    <h4 className="font-bold text-zinc-200 text-xs md:text-sm">पानी छिड़कें</h4>
                    <p className="text-zinc-500 text-[10px] md:text-xs leading-4">Splash cold water on face, neck and chest.</p>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 p-3 rounded-2xl flex flex-col gap-1.5 transition-colors">
                    <span className="text-2xl">👕</span>
                    <h4 className="font-bold text-zinc-200 text-xs md:text-sm">कपड़े ढीले करें</h4>
                    <p className="text-zinc-500 text-[10px] md:text-xs leading-4">Loosen tight clothes or heavy safety vests.</p>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 p-3 rounded-2xl flex flex-col gap-1.5 transition-colors">
                    <span className="text-2xl">🌳</span>
                    <h4 className="font-bold text-zinc-200 text-xs md:text-sm">छाया में लेटें</h4>
                    <p className="text-zinc-500 text-[10px] md:text-xs leading-4">Move immediately to a shaded cool zone or canopy.</p>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 p-3 rounded-2xl flex flex-col gap-1.5 transition-colors">
                    <span className="text-2xl">🥤</span>
                    <h4 className="font-bold text-zinc-200 text-xs md:text-sm">ORS ghol पिएं</h4>
                    <p className="text-zinc-500 text-[10px] md:text-xs leading-4">Slowly drink water with ORS, salt, or sugar.</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-4 w-full mt-4">
                <a 
                  href="tel:+919876543210" 
                  className="flex-1 py-3.5 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600 font-bold text-white text-center transition-all cursor-pointer flex items-center justify-center gap-2 text-sm"
                >
                  <PhoneCall className="h-4 w-4 text-orange-400" />
                  Call Supervisor
                </a>
                <button
                  onClick={onResolveSOS}
                  className="flex-1 py-3.5 px-4 rounded-2xl bg-green-600 hover:bg-green-500 font-bold text-white text-center transition-all cursor-pointer flex items-center justify-center gap-2 text-sm shadow-lg shadow-green-600/20"
                >
                  <CheckCircle className="h-4 w-4" />
                  Mark as Safe
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
