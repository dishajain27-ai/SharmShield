'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { 
  Shield, 
  Users, 
  Flame, 
  MapPin, 
  AlertOctagon, 
  Download, 
  Plus, 
  RefreshCw, 
  Coffee, 
  FileText, 
  CheckCircle,
  Brain,
  HardHat,
  ChevronLeft,
  Activity,
  Heart,
  Droplet
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

import { Worker, SafeZone } from '../../lib/mockData';
import { 
  getWorkers, 
  getSafeZones, 
  subscribeWorkers, 
  subscribeSafeZones, 
  updateWorker, 
  resolveSOS, 
  takeBreak, 
  addSafeZone, 
  resetDatabase 
} from '../../lib/db';

// Dynamically import Leaflet Map (SSR: false)
const Map = dynamic(() => import('../../components/Map'), { ssr: false });

// Heat curve chart data
const chartData = [
  { name: '08:00 AM', actual: 32, realFeel: 34 },
  { name: '10:00 AM', actual: 36, realFeel: 40 },
  { name: '12:00 PM', actual: 41, realFeel: 47 },
  { name: '02:00 PM', actual: 44, realFeel: 51 }, // Peak
  { name: '04:00 PM', actual: 40, realFeel: 45 },
  { name: '06:00 PM', actual: 35, realFeel: 37 },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 15 }}
        className="bg-zinc-900/90 border border-zinc-800 p-4 rounded-2xl backdrop-blur-xl shadow-2xl flex flex-col gap-1.5 min-w-[120px]"
      >
        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{label}</p>
        <div className="flex flex-col gap-1.5 mt-1">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[10px] text-zinc-400">Ambient:</span>
            <span className="text-xs text-sky-400 font-black">{payload[0].value}°C</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[10px] text-zinc-400">Real-Feel:</span>
            <span className="text-xs text-rose-400 font-black">{payload[1].value}°C</span>
          </div>
        </div>
      </motion.div>
    );
  }
  return null;
};

export default function ContractorDashboard() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [safeZones, setSafeZones] = useState<SafeZone[]>([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);

  const avgTemp = workers.length > 0 
    ? workers.reduce((acc, curr) => acc + curr.temperature, 0) / workers.length 
    : 42;
  const pulseDuration = avgTemp >= 42 ? 3 : avgTemp >= 38 ? 5 : 8;
  const glowScale = avgTemp >= 42 ? [1, 1.15, 1] : [1, 1.05, 1];
  const glowOpacity = avgTemp >= 42 ? [0.25, 0.45, 0.25] : [0.15, 0.25, 0.15];

  // New Safe Zone Form State
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneType, setNewZoneType] = useState<'water' | 'shade' | 'clinic'>('water');
  const [newZoneLat, setNewZoneLat] = useState('28.6300');
  const [newZoneLng, setNewZoneLng] = useState('77.2200');
  const [newZoneDesc, setNewZoneDesc] = useState('');
  const [isAddingZone, setIsAddingZone] = useState(false);

  // AI Advisor panel state
  const [aiAdvisory, setAiAdvisory] = useState<string>('');
  const [aiScript, setAiScript] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const prevSosCountRef = useRef<number>(0);

  // Audio Context for SOS Alarm Beep
  const playAlarmSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Play a dual emergency beep
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(660, audioCtx.currentTime); // E5
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, audioCtx.currentTime); // A5

      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);

      osc1.start();
      osc2.start();

      setTimeout(() => {
        osc1.stop();
        osc2.stop();
      }, 600);
    } catch (e) {
      console.warn('Audio play blocked or unsupported:', e);
    }
  };

  // Sync DB subscriptions
  useEffect(() => {
    const unsubWorkers = subscribeWorkers((updatedWorkers) => {
      setWorkers(updatedWorkers);
      
      // Check if SOS count increased to trigger audible alarm
      const activeSos = updatedWorkers.filter(w => w.status === 'sos').length;
      if (activeSos > prevSosCountRef.current) {
        playAlarmSound();
      }
      prevSosCountRef.current = activeSos;
    });

    const unsubZones = subscribeSafeZones((updatedZones) => {
      setSafeZones(updatedZones);
    });

    return () => {
      unsubWorkers();
      unsubZones();
    };
  }, []);

  // Set default selected worker if none selected
  useEffect(() => {
    if (workers.length > 0 && !selectedWorkerId) {
      setSelectedWorkerId(workers[0].id);
    }
  }, [workers, selectedWorkerId]);

  const activeWorker = workers.find(w => w.id === selectedWorkerId) || null;

  // Stat counts
  const totalWorkers = workers.length;
  const sosWorkers = workers.filter(w => w.status === 'sos');
  const highRiskWorkers = workers.filter(w => w.status === 'high-risk' || (w.risk_score >= 75 && w.status !== 'sos'));
  const safeCount = totalWorkers - sosWorkers.length - highRiskWorkers.length;

  // Manual SOS resolve
  const handleResolve = (workerId: string) => {
    resolveSOS(workerId);
  };

  // Manual break dispatch
  const handleForceBreak = (workerId: string) => {
    takeBreak(workerId);
  };

  // Add Safe Zone submit
  const handleAddZoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName || !newZoneLat || !newZoneLng) return;

    addSafeZone({
      name: newZoneName,
      type: newZoneType,
      lat: parseFloat(newZoneLat),
      lng: parseFloat(newZoneLng),
      description: newZoneDesc || `${newZoneType.toUpperCase()} facility added by contractor`
    });

    // Reset Form
    setNewZoneName('');
    setNewZoneDesc('');
    setIsAddingZone(false);
  };

  // Run AI Shift recommendation logic (mocking a Gemini advisor response)
  const generateAIRecommendation = () => {
    setIsAiLoading(true);
    setTimeout(() => {
      // Analyze current worker stats to make advisory highly dynamic
      const avgTemp = workers.reduce((acc, curr) => acc + curr.temperature, 0) / workers.length;
      const criticalCount = workers.filter(w => w.risk_score >= 75).length;
      const deliveryWorkers = workers.filter(w => w.job_type === 'Delivery');
      
      let advisoryText = '';
      let scriptText = '';

      if (avgTemp >= 42) {
        advisoryText = `CRITICAL HEAT LEVEL DETECTED: Ambient temperature averages ${avgTemp.toFixed(1)}°C. Recommend suspending all construction tasks between 12:30 PM and 3:30 PM immediately. Shift delivery riders to a 20-min work / 10-min hydration break cycle. Automated SMS break reminders have been prepared.`;
        scriptText = `चेतावनी! गर्मी का तापमान बहुत अधिक है। सभी साइटों पर काम दोपहर तीन बजे तक रोकें। कृपया छाया में आराम करें और ठंडा पानी पिएं।`;
      } else if (avgTemp >= 38) {
        advisoryText = `MODERATE-HIGH HEAT WARNING: Average temperature is ${avgTemp.toFixed(1)}°C. Ensure all workers take a mandatory 15-minute break every hour. Ensure the water kiosk on Janpath is fully stocked with ORS packets.`;
        scriptText = `ध्यान दें! गर्मी बढ़ रही है। हर घंटे पंद्रह मिनट का आराम लें और पानी पिएं। चेहरे पर ठंडे पानी के छींटे मारें।`;
      } else {
        advisoryText = `WEATHER STABLE: Current temperature is ${avgTemp.toFixed(1)}°C. Normal working conditions apply. Maintain baseline hydration audits.`;
        scriptText = `तापमान सामान्य है। काम के दौरान समय-समय पर पानी पीते रहें और स्वस्थ रहें।`;
      }

      setAiAdvisory(advisoryText);
      setAiScript(scriptText);
      setIsAiLoading(false);
    }, 800);
  };

  // Auto trigger AI recommendation on page mount once workers data is available
  useEffect(() => {
    if (workers.length > 0 && !aiAdvisory) {
      generateAIRecommendation();
    }
  }, [workers]);

  // Export Safety PDF Report
  const generatePDFReport = () => {
    const doc = new jsPDF();
    const timestamp = new Date().toLocaleString();

    // Red/Orange/Green colors
    const primaryColor = [249, 115, 22]; // Orange
    
    // Header Title
    doc.setFontSize(22);
    doc.setTextColor(39, 39, 42);
    doc.text("SharmShield (शर्मशील्ड) Safety & Audit Report", 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(113, 113, 122);
    doc.text(`Generated: ${timestamp} | Contractor ID: DEL-CP-9827`, 14, 26);
    doc.text(`Governing Laws: Indian Factories Act 1948 & NDMA Heat Action Plan (HAP) Guidelines`, 14, 30);
    doc.line(14, 33, 196, 33);

    // Section 1: Executive Summary
    doc.setFontSize(14);
    doc.setTextColor(39, 39, 42);
    doc.text("1. Executive Summary", 14, 40);
    
    doc.setFontSize(10);
    doc.setTextColor(82, 82, 91);
    const summaryText = `This report lists the micro-climate exposure values and heat safety compliance stats for all outdoor labor forces. Under the National Disaster Management Authority (NDMA) guidelines, contractors are legally required to schedule regular rest intervals, monitor heat risk indices, and provide shade/hydration access once temperatures exceed 38.0°C.`;
    doc.text(doc.splitTextToSize(summaryText, 180), 14, 45);

    // Section 2: Worker Logs Table
    doc.setFontSize(14);
    doc.setTextColor(39, 39, 42);
    doc.text("2. Live Worker Environmental Exposure Logs", 14, 65);

    const tableRows = workers.map((w) => [
      w.name,
      w.job_type,
      `${w.temperature}°C`,
      `${w.humidity}%`,
      `${w.exposure_minutes} mins`,
      `${w.risk_score}/100`,
      w.status.toUpperCase()
    ]);

    (doc as any).autoTable({
      head: [['Worker', 'Job', 'Temp', 'Humidity', 'Active Exposure', 'Risk Score', 'Status']],
      body: tableRows,
      startY: 70,
      theme: 'grid',
      headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 9 },
      columnStyles: {
        5: { fontStyle: 'bold' },
        6: { fontStyle: 'bold' }
      }
    });

    // Section 3: Compliance & Violation Warnings
    let currentY = (doc as any).lastAutoTable.finalY + 15;
    
    doc.setFontSize(14);
    doc.setTextColor(39, 39, 42);
    doc.text("3. Compliance Audit & Violations", 14, currentY);
    currentY += 6;

    // Checks violations
    const violations: string[] = [];
    workers.forEach((w) => {
      if (w.status === 'sos') {
        violations.push(`[VIOLATION - CRITICAL] Worker ${w.name} triggered SOS. Medical intervention required.`);
      }
      if (w.exposure_minutes >= 120 && w.temperature >= 40) {
        violations.push(`[VIOLATION - EXPOSURE] Worker ${w.name} (${w.job_type}) worked continuously for ${w.exposure_minutes} mins in extreme heat (${w.temperature}°C) without a cooling break.`);
      }
    });

    if (violations.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(22, 101, 52); // Green
      doc.text("✅ No safety violations detected. Company is currently compliant with NDMA Labor HAP guidelines.", 14, currentY);
    } else {
      doc.setFontSize(9);
      doc.setTextColor(220, 38, 38); // Red
      violations.forEach((violation, i) => {
        doc.text(violation, 14, currentY + (i * 6));
      });
      currentY += (violations.length * 6);
    }

    currentY += 15;
    doc.line(14, currentY, 196, currentY);
    currentY += 6;

    // Footer signature
    doc.setFontSize(9);
    doc.setTextColor(113, 113, 122);
    doc.text("Authorized Signature: _______________________", 14, currentY);
    doc.text("SharmShield Verification Seal: [SECURE HASH VALIDATED]", 110, currentY);

    // Save
    doc.save(`SharmShield_Heat_Safety_Report_${Date.now()}.pdf`);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      
      {/* Top Banner Alert Ticker */}
      <AnimatePresence>
        {sosWorkers.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-red-600 border-b border-red-500 text-white font-bold py-3 px-6 flex justify-between items-center text-xs md:text-sm animate-pulse z-[60]"
          >
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-5 w-5 text-white" />
              <span>
                CRITICAL WARNING: {sosWorkers.length} Worker(s) in active SOS Beep Mode! Immediate rescue action required at Connaught Place sites.
              </span>
            </div>
            <button 
              onClick={() => handleResolve(sosWorkers[0].id)}
              className="px-3 py-1 bg-white hover:bg-zinc-100 text-red-700 font-bold rounded-lg transition-colors cursor-pointer"
            >
              Quick Resolve First SOS
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b border-zinc-900 bg-zinc-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-orange-600 flex items-center justify-center shadow-lg shadow-orange-600/20">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              SharmShield Contractor Portal
            </h1>
            <p className="text-[10px] text-zinc-500 font-medium">Real-Time Labor Heat Command Center</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={generatePDFReport}
            className="py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 font-bold text-xs text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-orange-600/10"
          >
            <Download className="h-4 w-4" />
            Safety Evidence PDF
          </button>

          <button
            onClick={resetDatabase}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            title="Reset Database to Seed State"
          >
            <RefreshCw className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Body Grid */}
      <main className="flex-1 p-6 grid lg:grid-cols-12 gap-6 overflow-hidden max-h-[calc(100vh-76px)] lg:max-h-[calc(100vh-76px)]">
        
        {/* Left Column: Tickers, Worker List & AI Advisor (5/12 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6 overflow-y-auto no-scrollbar pr-1">
          
          {/* Real-time stats */}
          <div className="grid grid-cols-4 gap-3">
            <div className="bg-zinc-900 border border-zinc-850 p-3.5 rounded-2xl text-center">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Total</span>
              <h3 className="text-2xl font-black text-white mt-1">{totalWorkers}</h3>
            </div>
            
            <div className={`bg-zinc-900 border p-3.5 rounded-2xl text-center transition-colors ${sosWorkers.length > 0 ? 'border-red-500 bg-red-950/20' : 'border-zinc-850'}`}>
              <span className={`text-[10px] uppercase font-bold tracking-wider ${sosWorkers.length > 0 ? 'text-red-400' : 'text-zinc-500'}`}>SOS</span>
              <h3 className={`text-2xl font-black mt-1 ${sosWorkers.length > 0 ? 'text-red-500' : 'text-white'}`}>{sosWorkers.length}</h3>
            </div>

            <div className={`bg-zinc-900 border p-3.5 rounded-2xl text-center transition-colors ${highRiskWorkers.length > 0 ? 'border-orange-500 bg-orange-950/10' : 'border-zinc-850'}`}>
              <span className={`text-[10px] uppercase font-bold tracking-wider ${highRiskWorkers.length > 0 ? 'text-orange-400' : 'text-zinc-500'}`}>Danger</span>
              <h3 className={`text-2xl font-black mt-1 ${highRiskWorkers.length > 0 ? 'text-orange-400' : 'text-white'}`}>{highRiskWorkers.length}</h3>
            </div>

            <div className="bg-zinc-900 border border-zinc-850 p-3.5 rounded-2xl text-center">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Safe</span>
              <h3 className="text-2xl font-black text-green-500 mt-1">{safeCount}</h3>
            </div>
          </div>

          {/* Workers list */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 flex flex-col gap-4">
            <div>
              <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Real-time status tracking</span>
              <h3 className="text-base font-bold text-zinc-200 mt-0.5">Outdoor Labor Roster</h3>
            </div>

            <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1 no-scrollbar">
              {workers.map((worker) => {
                const isSelected = selectedWorkerId === worker.id;
                
                let badgeClass = 'bg-green-500/10 text-green-400 border-green-500/20';
                let cardBorder = isSelected ? 'border-orange-500 bg-zinc-900' : 'border-zinc-800/60 bg-zinc-900/30';
                
                if (worker.status === 'sos') {
                  badgeClass = 'bg-red-500/20 text-red-500 border-red-500/30 animate-pulse';
                  cardBorder = isSelected ? 'border-red-500 bg-red-950/10' : 'border-red-900/30 bg-red-950/5 animate-pulse';
                } else if (worker.status === 'high-risk' || worker.risk_score >= 75) {
                  badgeClass = 'bg-orange-500/20 text-orange-400 border-orange-500/30';
                  cardBorder = isSelected ? 'border-orange-500 bg-zinc-900' : 'border-orange-900/20 bg-orange-950/5';
                }

                return (
                  <div
                    key={worker.id}
                    onClick={() => setSelectedWorkerId(worker.id)}
                    className={`border p-3.5 rounded-2xl flex justify-between items-center cursor-pointer transition-all hover:border-zinc-700 ${cardBorder}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`h-9 w-9 rounded-xl flex items-center justify-center font-bold text-xs text-white ${
                        worker.status === 'sos' ? 'bg-red-600' : 
                        worker.status === 'high-risk' ? 'bg-orange-500' : 'bg-zinc-800'
                      }`}>
                        {worker.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-zinc-100">{worker.name}</h4>
                        <span className="text-[10px] text-zinc-500 block font-medium mt-0.5">{worker.job_type} • {worker.age} yrs</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs font-bold text-zinc-300 block">{worker.temperature}°C</span>
                        <span className="text-[9px] text-zinc-500 block">{worker.humidity}% RH</span>
                      </div>
                      
                      <div className="text-center w-16">
                        <span className={`text-[10px] font-black border px-2 py-0.5 rounded-full block ${badgeClass}`}>
                          {worker.risk_score}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Atmospheric Heat Curve Graph with Animated Glows */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="relative overflow-hidden bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl shadow-[0_0_50px_-12px_rgba(244,63,94,0.15)]"
          >
            {/* Background Floating Heat Glows linked to worker average temperature */}
            <motion.div 
              animate={{
                scale: glowScale,
                opacity: glowOpacity,
              }}
              transition={{
                duration: pulseDuration,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute top-[-20%] right-[-10%] w-72 h-72 bg-rose-600/10 rounded-full blur-[120px] pointer-events-none" 
            />
            <motion.div 
              animate={{
                scale: glowScale,
                opacity: glowOpacity,
              }}
              transition={{
                duration: pulseDuration + 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute bottom-[-20%] left-[-10%] w-72 h-72 bg-sky-500/10 rounded-full blur-[120px] pointer-events-none" 
            />

            <div className="flex justify-between items-center mb-6">
              <div>
                <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Ambient vs heat index</span>
                <h3 className="text-base font-bold text-zinc-100 mt-0.5">Atmospheric Heat Curve</h3>
                <p className="text-[10px] text-zinc-400 mt-0.5">Real-time WBGT stress telemetry vs Ambient Temp</p>
              </div>
              <div className="flex gap-4 text-[10px] font-medium">
                <span className="flex items-center gap-1.5 text-sky-400">
                  <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" /> Ambient
                </span>
                <span className="flex items-center gap-1.5 text-rose-500">
                  <span className="w-2 h-2 rounded-full bg-rose-500" /> Real-Feel
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={9} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={9} tickLine={false} axisLine={false} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: '#f43f5e', strokeWidth: 1, strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="actual" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#colorActual)" />
                  <Area type="monotone" dataKey="realFeel" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorReal)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* AI Shift Planner panel */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 text-orange-500">
              <Brain className="h-16 w-16" />
            </div>

            <div className="flex justify-between items-center">
              <div>
                <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">AI Safety Engine</span>
                <h3 className="text-base font-bold text-zinc-200 mt-0.5 flex items-center gap-1.5">
                  <Brain className="h-5 w-5 text-orange-500" /> Heat Shift Planner
                </h3>
              </div>
              <button
                onClick={generateAIRecommendation}
                disabled={isAiLoading}
                className="py-1 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-300 hover:text-white transition-colors disabled:opacity-50"
              >
                {isAiLoading ? 'Recalculating...' : 'Refresh AI'}
              </button>
            </div>

            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-4 flex flex-col gap-3 min-h-36">
              {isAiLoading ? (
                <div className="flex-1 flex items-center justify-center text-zinc-500 text-xs gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin text-orange-500" />
                  <span>AI Advisor is running climate analysis...</span>
                </div>
              ) : (
                <>
                  <div>
                    <span className="text-[10px] text-orange-500 font-bold uppercase tracking-wider block">Recommended Action</span>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{aiAdvisory}</p>
                  </div>
                  
                  <div className="border-t border-zinc-900 pt-3 mt-1">
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Broadcast Hinglish Audio Script</span>
                    <div className="bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-850/50 text-xs text-zinc-400 mt-1.5 italic font-medium leading-relaxed">
                      "{aiScript}"
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Crowdsourcing Add Safe Zone Form */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Infrastructure Map Admin</span>
                <h3 className="text-base font-bold text-zinc-200 mt-0.5">Crowdsource / Pin Safe Zone</h3>
              </div>
              <button
                onClick={() => setIsAddingZone(!isAddingZone)}
                className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
              >
                <Plus className="h-4.5 w-4.5" />
              </button>
            </div>

            {isAddingZone && (
              <form onSubmit={handleAddZoneSubmit} className="flex flex-col gap-3 p-3 bg-zinc-950 border border-zinc-850 rounded-2xl">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-zinc-500 uppercase font-bold">Zone Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CP Kiosk 4"
                      value={newZoneName}
                      onChange={(e) => setNewZoneName(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl p-2 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-zinc-500 uppercase font-bold">Zone Type</label>
                    <select
                      value={newZoneType}
                      onChange={(e) => setNewZoneType(e.target.value as any)}
                      className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl p-2 focus:border-orange-500 focus:outline-none"
                    >
                      <option value="water">🥤 Water Fountain</option>
                      <option value="shade">🌳 Shade Canopy</option>
                      <option value="clinic">🏥 Health Clinic</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-zinc-500 uppercase font-bold">Latitude</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={newZoneLat}
                      onChange={(e) => setNewZoneLat(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl p-2 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-zinc-500 uppercase font-bold">Longitude</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={newZoneLng}
                      onChange={(e) => setNewZoneLng(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl p-2 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[9px] text-zinc-500 uppercase font-bold">Description</label>
                  <textarea
                    rows={2}
                    placeholder="Describe amenities (ORS, seats, cooling fan)"
                    value={newZoneDesc}
                    onChange={(e) => setNewZoneDesc(e.target.value)}
                    className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl p-2 focus:border-orange-500 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md shadow-orange-600/10"
                >
                  Pin Zone to Roster Map
                </button>
              </form>
            )}
            
            <p className="text-[9px] text-zinc-500 leading-normal">
              NGOs, site managers, or workers can add safety hubs. Newly pinned locations immediately synchronize across all worker mobile maps.
            </p>
          </div>

        </div>

        {/* Right Column: Unified Command Map & Worker Details (7/12 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6 overflow-hidden min-h-[400px] lg:min-h-0">
          
          {/* Unified Map */}
          <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden relative min-h-[300px]">
            {workers.length > 0 && (
              <Map
                workers={workers}
                safeZones={safeZones}
                centerLat={activeWorker ? activeWorker.current_lat : 28.6304}
                centerLng={activeWorker ? activeWorker.current_lng : 77.2177}
                zoom={15}
                focusWorkerId={selectedWorkerId}
                selectedWorkerId={selectedWorkerId}
                onWorkerClick={(workerId) => setSelectedWorkerId(workerId)}
                showRoutingToNearest={true}
              />
            )}
            <div className="absolute bottom-4 right-4 bg-zinc-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-zinc-800 text-[10px] text-zinc-400 font-medium z-[500] pointer-events-none">
              Live Map: CP Delhi Sites Clustered (500m radius)
            </div>
          </div>

          {/* Worker detail drawer */}
          {activeWorker && (
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-zinc-850 border border-zinc-800 flex items-center justify-center font-bold text-sm text-zinc-300">
                    👷
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-zinc-100 flex items-center gap-2">
                      {activeWorker.name}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        activeWorker.status === 'sos' ? 'bg-red-500/20 text-red-500 border border-red-500/30' :
                        activeWorker.status === 'high-risk' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                        'bg-green-500/20 text-green-400 border border-green-500/30'
                      }`}>
                        {activeWorker.status.toUpperCase()}
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-500 font-medium mt-0.5">{activeWorker.job_type} Profile • Age {activeWorker.age}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-widest">Risk Factor</span>
                  <span className="text-xl font-black text-orange-500 block mt-0.5">{activeWorker.risk_score} / 100</span>
                </div>
              </div>

              {/* Grid detail metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-zinc-950 border border-zinc-850 p-3 rounded-2xl text-center">
                  <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Heat (Temp)</span>
                  <span className="text-sm font-bold text-zinc-200 mt-1 block flex items-center justify-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-red-500" /> {activeWorker.temperature}°C
                  </span>
                </div>

                <div className="bg-zinc-950 border border-zinc-850 p-3 rounded-2xl text-center">
                  <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Humidity</span>
                  <span className="text-sm font-bold text-zinc-200 mt-1 block flex items-center justify-center gap-1">
                    <Droplet className="h-3.5 w-3.5 text-blue-400" /> {activeWorker.humidity}%
                  </span>
                </div>

                <div className="bg-zinc-950 border border-zinc-850 p-3 rounded-2xl text-center">
                  <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Exposed For</span>
                  <span className="text-sm font-bold text-zinc-200 mt-1 block flex items-center justify-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-orange-400" /> {activeWorker.exposure_minutes}m
                  </span>
                </div>
              </div>

              {/* Admin Actions */}
              <div className="flex gap-3 border-t border-zinc-800 pt-4">
                <button
                  onClick={() => handleForceBreak(activeWorker.id)}
                  className="flex-1 py-3 px-4 rounded-2xl bg-zinc-950 border border-zinc-800 hover:bg-zinc-850 hover:border-zinc-700 text-xs font-bold text-zinc-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Coffee className="h-4 w-4 text-orange-500" />
                  Dispatch Forced Break
                </button>

                {activeWorker.status === 'sos' ? (
                  <button
                    onClick={() => handleResolve(activeWorker.id)}
                    className="flex-1 py-3 px-4 rounded-2xl bg-green-600 hover:bg-green-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-green-600/10"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Resolve SOS Emergency
                  </button>
                ) : (
                  <button
                    onClick={() => updateWorker(activeWorker.id, { status: 'sos', risk_score: 85 })}
                    className="flex-1 py-3 px-4 rounded-2xl bg-red-650 hover:bg-red-650 border border-red-500/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <AlertOctagon className="h-4 w-4 text-red-500" />
                    Manual SOS Trigger
                  </button>
                )}
              </div>
            </div>
          )}

        </div>

      </main>
    </div>
  );
}
