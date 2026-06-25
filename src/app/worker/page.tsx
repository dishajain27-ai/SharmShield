'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { 
  Shield, 
  Flame, 
  MapPin, 
  Volume2, 
  Mic, 
  MicOff,
  CloudSun, 
  Droplet, 
  Coffee,
  AlertTriangle,
  ChevronLeft,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { Worker, SafeZone } from '../../lib/mockData';
import { 
  getWorkers, 
  updateWorker, 
  getSafeZones, 
  subscribeWorkers, 
  subscribeSafeZones, 
  triggerSOS, 
  resolveSOS, 
  takeBreak,
  resetDatabase
} from '../../lib/db';
import SOSModal from '../../components/SOSModal';

// Dynamically import Leaflet Map (SSR: false to avoid window errors)
const Map = dynamic(() => import('../../components/Map'), { ssr: false });

export default function WorkerApp() {
  // Demo simulation state
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('worker-1');
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [safeZones, setSafeZones] = useState<SafeZone[]>([]);
  
  // Weather simulation
  const [simTemp, setSimTemp] = useState<number>(42);
  const [simHumidity, setSimHumidity] = useState<number>(50);
  
  // Voice states
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  
  // Modal state
  const [isSosOpen, setIsSosOpen] = useState(false);

  const recognitionRef = useRef<any>(null);
  const lastAlertScoreRef = useRef<number>(0);

  // Sync with DB subscriptions
  useEffect(() => {
    const unsubWorkers = subscribeWorkers((updatedWorkers) => {
      setWorkers(updatedWorkers);
    });

    const unsubZones = subscribeSafeZones((updatedZones) => {
      setSafeZones(updatedZones);
    });

    return () => {
      unsubWorkers();
      unsubZones();
    };
  }, []);

  // Get active worker
  const activeWorker = workers.find((w) => w.id === selectedWorkerId) || workers[0];

  // Sync weather sliders when worker changes
  useEffect(() => {
    if (activeWorker) {
      setSimTemp(activeWorker.temperature);
      setSimHumidity(activeWorker.humidity);
      
      // Auto open SOS modal if worker status is SOS
      if (activeWorker.status === 'sos') {
        setIsSosOpen(true);
      } else {
        setIsSosOpen(false);
      }
    }
  }, [selectedWorkerId, workers]);

  // Recalculate risk on weather slider change
  useEffect(() => {
    if (!activeWorker) return;
    
    // Update worker in DB which automatically calculates risk score
    updateWorker(selectedWorkerId, {
      temperature: simTemp,
      humidity: simHumidity
    });
  }, [simTemp, simHumidity, selectedWorkerId]);

  // Text to Speech logic (TTS) - Optimized for native Hindi clarity
  const speakHindi = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    
    window.speechSynthesis.cancel(); // stop current speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'hi-IN'; // Indian-Hindi voice accent
    
    // Retrieve voices and select native hi-IN voice if present
    const voices = window.speechSynthesis.getVoices();
    const hindiVoice = voices.find(
      (v) => v.lang.toLowerCase().includes('hi-in') || v.lang.toLowerCase().startsWith('hi')
    );
    if (hindiVoice) {
      utterance.voice = hindiVoice;
    }
    
    utterance.rate = 0.82; // Slightly slower for crisp clear articulation
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  // Trigger TTS voice warning when risk is Critical (>75) and increases significantly
  useEffect(() => {
    if (!activeWorker) return;
    
    if (activeWorker.risk_score >= 75 && activeWorker.status !== 'sos') {
      // Voice alert only triggers if the score passes 75 and we haven't alerted recently for this high level
      if (lastAlertScoreRef.current < 75) {
        speakHindi("चेतावनी! गर्मी का स्तर बहुत खतरनाक है। कृपया अगले पंद्रह मिनट काम रोकें, पानी पीजिए और छायादार जगह पर आराम कीजिए।");
        lastAlertScoreRef.current = activeWorker.risk_score;
      }
    } else if (activeWorker.risk_score < 75) {
      lastAlertScoreRef.current = activeWorker.risk_score;
    }
  }, [activeWorker?.risk_score, activeWorker?.status]);

  // Speech Recognition (STT) for voice command SOS
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError("Speech recognition not supported on this browser.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'hi-IN'; // Hindi/Hinglish

    rec.onresult = (event: any) => {
      const result = event.results[event.results.length - 1][0].transcript.toLowerCase();
      console.log('Speech result:', result);

      if (
        result.includes('chakkar') || 
        result.includes('garm') || 
        result.includes('emergency') || 
        result.includes('bachao') ||
        result.includes('behoshi')
      ) {
        triggerActiveSOS();
      }
    };

    rec.onerror = (err: any) => {
      console.error('Speech error:', err);
      setSpeechError(`Error: ${err.error}`);
      setIsListening(false);
    };

    rec.onend = () => {
      // Auto restart if still marked as listening
      if (isListening) {
        rec.start();
      }
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [isListening]);

  const toggleSpeechRecognition = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setSpeechError(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
        speakHindi("शर्मशील्ड वॉइस मॉनिटर चालू है। चक्कर या घबराहट महसूस होने पर बोलें।");
      } catch (e) {
        console.error(e);
      }
    }
  };

  const triggerActiveSOS = () => {
    triggerSOS(selectedWorkerId);
    setIsSosOpen(true);
    speakHindi("आपातकालीन सहायता संकेत भेज दिया गया है। आपकी लोकेशन ठेकेदार और डॉक्टर को भेज दी गई है। कृपया तुरंत छाया में लेट जाएं।");
  };

  const resolveActiveSOS = () => {
    resolveSOS(selectedWorkerId);
    setIsSosOpen(false);
  };

  const handleTakeBreak = () => {
    takeBreak(selectedWorkerId);
    speakHindi("आराम का समय शुरू हो चुका है। आपका रिस्क स्कोर अब कम हो रहा है।");
  };

  // Find nearest safe zone distance
  const getNearestSafeZone = (): { zone: SafeZone; distance: number } | null => {
    if (!activeWorker || safeZones.length === 0) return null;
    
    let nearest: SafeZone | null = null;
    let minDistance = Infinity;

    // Haversine distance
    safeZones.forEach((zone) => {
      const R = 6371000; // Earth radius in meters
      const phi1 = activeWorker.current_lat * Math.PI / 180;
      const phi2 = zone.lat * Math.PI / 180;
      const dPhi = (zone.lat - activeWorker.current_lat) * Math.PI / 180;
      const dLambda = (zone.lng - activeWorker.current_lng) * Math.PI / 180;

      const a = Math.sin(dPhi/2) * Math.sin(dPhi/2) +
                Math.cos(phi1) * Math.cos(phi2) *
                Math.sin(dLambda/2) * Math.sin(dLambda/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const dist = R * c;

      if (dist < minDistance) {
        minDistance = dist;
        nearest = zone;
      }
    });

    return nearest ? { zone: nearest, distance: Math.round(minDistance) } : null;
  };

  const nearestInfo = getNearestSafeZone();

  // Color scheme based on risk score
  const getRiskColor = (score: number) => {
    if (score >= 75) return { border: 'border-red-500', text: 'text-red-500', bg: 'bg-red-500/10', title: 'Critical Danger', hex: '#ef4444' };
    if (score >= 55) return { border: 'border-orange-500', text: 'text-orange-500', bg: 'bg-orange-500/10', title: 'High Risk', hex: '#f97316' };
    if (score >= 35) return { border: 'border-yellow-500', text: 'text-yellow-500', bg: 'bg-yellow-500/10', title: 'Moderate', hex: '#eab308' };
    return { border: 'border-green-500', text: 'text-green-500', bg: 'bg-green-500/10', title: 'Normal Safety', hex: '#22c55e' };
  };

  const riskStyle = activeWorker ? getRiskColor(activeWorker.risk_score) : getRiskColor(0);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col max-w-md mx-auto relative border-x border-zinc-900 shadow-2xl">
      {/* Header */}
      <header className="px-4 py-4 border-b border-zinc-900 bg-zinc-900/60 backdrop-blur-md sticky top-0 z-50 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer">
          <ChevronLeft className="h-5 w-5" />
          <span className="text-xs font-semibold">Home</span>
        </Link>
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-orange-500 animate-pulse" />
          <span className="font-extrabold tracking-tight text-sm">SharmShield Worker</span>
        </div>
        <button 
          onClick={() => {
            resetDatabase();
            speakHindi("सिस्टम रीसेट पूरा हो गया है।");
          }}
          title="Reset database to default seed"
          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      {/* Main UI */}
      {activeWorker ? (
        <main className="flex-1 p-4 flex flex-col gap-5 overflow-y-auto pb-24">
          
          {/* Worker Selector (Simulation Only) */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-4 flex flex-col gap-3">
            <div>
              <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Simulator Settings</span>
              <h3 className="text-sm font-bold text-zinc-200 mt-0.5">Select Worker & Adjust Weather</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-zinc-400">Active Profile</label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs rounded-xl p-2.5 focus:border-orange-500 focus:outline-none"
                >
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.job_type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 justify-center bg-zinc-950 border border-zinc-850 p-2 rounded-xl text-center">
                <span className="text-[9px] text-zinc-500">Metabolic Modifier</span>
                <span className="text-orange-500 font-bold text-xs">
                  {activeWorker.job_type === 'Construction' || activeWorker.job_type === 'Labour' ? '+12 Critical' : 
                   activeWorker.job_type === 'Delivery' ? '+6 Outdoor' : 
                   activeWorker.job_type === 'Supervisor' ? '+2 Walking' : '+0 Light'}
                </span>
              </div>
            </div>

            {/* Weather Sliders */}
            <div className="flex flex-col gap-3 mt-1 pt-3 border-t border-zinc-800">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <CloudSun className="h-4 w-4 text-orange-400" /> Temperature (T)
                  </span>
                  <span className="text-orange-400 font-bold">{simTemp}°C</span>
                </div>
                <input
                  type="range"
                  min="25"
                  max="50"
                  step="0.5"
                  value={simTemp}
                  onChange={(e) => setSimTemp(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <Droplet className="h-4 w-4 text-blue-400" /> Relative Humidity (RH)
                  </span>
                  <span className="text-blue-400 font-bold">{simHumidity}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90"
                  value={simHumidity}
                  onChange={(e) => setSimHumidity(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Risk Meter Gauge */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 flex flex-col items-center gap-5 relative overflow-hidden">
            
            {/* Pulsing overlay if warning is critical */}
            {activeWorker.risk_score >= 75 && (
              <div className="absolute inset-0 bg-red-600/5 animate-pulse pointer-events-none" />
            )}

            <div className="text-center">
              <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Personal heat risk status</span>
              <h2 className="text-lg font-bold text-zinc-100 mt-0.5">{activeWorker.name}</h2>
            </div>

            {/* Circular Gauge */}
            <div className="relative h-44 w-44 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background circle */}
                <circle
                  cx="88"
                  cy="88"
                  r="70"
                  stroke="#1c1917"
                  strokeWidth="12"
                  fill="transparent"
                />
                {/* Colored circle */}
                <circle
                  cx="88"
                  cy="88"
                  r="70"
                  stroke={riskStyle.hex}
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={440}
                  strokeDashoffset={440 - (440 * activeWorker.risk_score) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              
              <div className="absolute flex flex-col items-center text-center">
                <span className="text-4xl font-black tracking-tight" style={{ color: riskStyle.hex }}>
                  {activeWorker.risk_score}
                </span>
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                  Risk Index
                </span>
                <span className={`text-[10px] font-black uppercase mt-1 px-2.5 py-0.5 rounded-full ${riskStyle.bg} ${riskStyle.text}`}>
                  {riskStyle.title}
                </span>
              </div>
            </div>

            {/* Audio Alert Trigger */}
            <div className="flex gap-3 w-full border-t border-zinc-800 pt-4">
              <button
                onClick={() => speakHindi(`गर्मी का स्तर अभी ${activeWorker.risk_score} प्रतिशत है। कृपया अपना ध्यान रखें।`)}
                className="flex-1 py-3 px-4 rounded-2xl bg-zinc-950 border border-zinc-800 hover:bg-zinc-850 hover:border-zinc-700 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-zinc-300 hover:text-white"
              >
                <Volume2 className="h-4.5 w-4.5 text-orange-500" />
                Listen (सुनें)
              </button>

              <button
                onClick={toggleSpeechRecognition}
                className={`flex-1 py-3 px-4 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isListening 
                    ? 'bg-orange-500/10 border-orange-500 text-orange-400' 
                    : 'bg-zinc-950 border-zinc-800 hover:bg-zinc-850 hover:border-zinc-700 text-zinc-300 hover:text-white'
                }`}
              >
                {isListening ? (
                  <>
                    <Mic className="h-4.5 w-4.5 text-orange-500 animate-bounce" />
                    Listening...
                  </>
                ) : (
                  <>
                    <MicOff className="h-4.5 w-4.5 text-zinc-500" />
                    Voice SOS
                  </>
                )}
              </button>
            </div>

            {/* Speech error alerts */}
            {speechError && (
              <div className="w-full flex items-center gap-1.5 text-red-500 text-[10px] justify-center bg-red-500/5 p-2 rounded-xl border border-red-500/10">
                <AlertTriangle className="h-3 w-3" />
                <span>{speechError}</span>
              </div>
            )}
            
            {isListening && (
              <div className="w-full text-center text-zinc-500 text-[9px] font-mono leading-tight">
                Try saying: <span className="text-orange-400 font-semibold">"Chakkar aa raha hai"</span> or <span className="text-orange-400 font-semibold">"Emergency"</span> to trigger SOS hands-free.
              </div>
            )}
          </div>

          {/* Action Log / Breaks Log */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-4 flex flex-col justify-between">
              <div>
                <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-widest">Hydration & breaks</span>
                <p className="text-xs text-zinc-400 mt-1">Exposed for:</p>
                <h4 className="text-2xl font-black text-white mt-1">{activeWorker.exposure_minutes} <span className="text-xs text-zinc-500 font-normal">mins</span></h4>
              </div>
              <button
                onClick={handleTakeBreak}
                className="mt-4 w-full py-2.5 px-3 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coffee className="h-4 w-4" />
                Cooling Break
              </button>
            </div>

            <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-4 flex flex-col justify-between">
              <div>
                <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-widest">Shade & Rest Kiosks</span>
                {nearestInfo ? (
                  <div className="mt-1">
                    <p className="text-xs text-zinc-400 font-semibold truncate">{nearestInfo.zone.name}</p>
                    <p className="text-sm font-black text-orange-500 mt-1">{nearestInfo.distance}m <span className="text-[10px] text-zinc-500 font-normal">away</span></p>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 mt-1">No resting zones found nearby.</p>
                )}
              </div>
              {nearestInfo && (
                <a 
                  href={`https://www.google.com/maps?q=${nearestInfo.zone.lat},${nearestInfo.zone.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white font-bold text-xs text-center transition-all flex items-center justify-center gap-1"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Get Directions
                </a>
              )}
            </div>
          </div>

          {/* Map Section */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-4 flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Safe Zones & Shade Map</span>
                <h3 className="text-sm font-bold text-zinc-200 mt-0.5">Nearby Safe Havens (500m)</h3>
              </div>
              <div className="flex gap-2">
                <span className="flex items-center gap-1 text-[10px] text-zinc-400 bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded-md">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Shade
                </span>
                <span className="flex items-center gap-1 text-[10px] text-zinc-400 bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded-md">
                  <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" /> Water
                </span>
              </div>
            </div>

            <div className="h-60 w-full rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950 relative">
              <Map
                workers={[activeWorker]}
                safeZones={safeZones}
                centerLat={activeWorker.current_lat}
                centerLng={activeWorker.current_lng}
                zoom={16}
                showRoutingToNearest={true}
                focusWorkerId={activeWorker.id}
              />
            </div>
            
            {nearestInfo && (
              <div className="text-[10px] text-zinc-400 bg-zinc-950 p-3 rounded-xl border border-zinc-850 leading-relaxed flex gap-2">
                <span className="text-base">💡</span>
                <div>
                  <strong>Tip:</strong> The dotted line points to the nearest cooling spot: <strong className="text-zinc-200">{nearestInfo.zone.name}</strong>. Head there if you feel dizzy or hot.
                </div>
              </div>
            )}
          </div>

        </main>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-zinc-500 gap-2">
          <LoaderIcon className="h-8 w-8 animate-spin text-orange-500" />
          <span>Loading worker dashboard...</span>
        </div>
      )}

      {/* Persistent SOS Trigger Button at bottom */}
      {activeWorker && (
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent sticky bottom-0 z-40 border-t border-zinc-900/30">
          <button
            onClick={triggerActiveSOS}
            className={`w-full py-4 rounded-2xl font-black text-lg tracking-wider text-white border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeWorker.status === 'sos'
                ? 'bg-red-700 border-red-500 animate-pulse'
                : 'bg-red-600 hover:bg-red-500 border-red-500 pulse-sos shadow-lg shadow-red-600/30'
            }`}
          >
            🚨 EMERGENCY SOS (दबाएं) 🚨
          </button>
        </div>
      )}

      {/* SOS Overlay Modal */}
      {activeWorker && (
        <SOSModal
          isOpen={isSosOpen}
          onCancel={() => setIsSosOpen(false)}
          onTriggerSOS={triggerActiveSOS}
          onResolveSOS={resolveActiveSOS}
          workerName={activeWorker.name}
          workerLat={activeWorker.current_lat}
          workerLng={activeWorker.current_lng}
          status={activeWorker.status}
        />
      )}
    </div>
  );
}

// Simple loader icon
function LoaderIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
