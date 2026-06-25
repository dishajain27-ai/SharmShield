import { Worker, SafeZone, INITIAL_WORKERS, INITIAL_SAFE_ZONES } from './mockData';
import { calculateRiskScore } from './math';

const WORKERS_KEY = 'sharmshield_workers';
const SAFE_ZONES_KEY = 'sharmshield_safe_zones';
const CHANNEL_NAME = 'sharmshield_db_sync';

// Local BroadcastChannel for cross-tab real-time communication
let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined') {
  broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
}

// Subscriptions storage
const workerSubscriptions: Set<(workers: Worker[]) => void> = new Set();
const zoneSubscriptions: Set<(zones: SafeZone[]) => void> = new Set();

// Listen for updates from other tabs
if (broadcastChannel) {
  broadcastChannel.onmessage = (event) => {
    const { type, data } = event.data;
    if (type === 'WORKERS_UPDATED') {
      workerSubscriptions.forEach((cb) => cb(data));
    } else if (type === 'ZONES_UPDATED') {
      zoneSubscriptions.forEach((cb) => cb(data));
    }
  };
}

/**
 * Gets all workers from localStorage or seeds them if empty.
 */
export function getWorkers(): Worker[] {
  if (typeof window === 'undefined') return INITIAL_WORKERS;
  
  const stored = localStorage.getItem(WORKERS_KEY);
  if (!stored) {
    localStorage.setItem(WORKERS_KEY, JSON.stringify(INITIAL_WORKERS));
    return INITIAL_WORKERS;
  }
  
  return JSON.parse(stored);
}

/**
 * Gets all safe zones from localStorage or seeds them if empty.
 */
export function getSafeZones(): SafeZone[] {
  if (typeof window === 'undefined') return INITIAL_SAFE_ZONES;
  
  const stored = localStorage.getItem(SAFE_ZONES_KEY);
  if (!stored) {
    localStorage.setItem(SAFE_ZONES_KEY, JSON.stringify(INITIAL_SAFE_ZONES));
    return INITIAL_SAFE_ZONES;
  }
  
  return JSON.parse(stored);
}

/**
 * Saves workers and notifies all subscriptions and open tabs.
 */
function saveWorkers(workers: Worker[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(WORKERS_KEY, JSON.stringify(workers));
  
  // Notify local subscribers
  workerSubscriptions.forEach((cb) => cb(workers));
  
  // Notify other tabs
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'WORKERS_UPDATED', data: workers });
  }
}

/**
 * Saves safe zones and notifies all subscriptions and open tabs.
 */
function saveSafeZones(zones: SafeZone[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SAFE_ZONES_KEY, JSON.stringify(zones));
  
  // Notify local subscribers
  zoneSubscriptions.forEach((cb) => cb(zones));
  
  // Notify other tabs
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'ZONES_UPDATED', data: zones });
  }
}

/**
 * Subscribes to real-time worker changes.
 * Returns an unsubscribe function.
 */
export function subscribeWorkers(callback: (workers: Worker[]) => void): () => void {
  workerSubscriptions.add(callback);
  // Call immediately with current state
  callback(getWorkers());
  
  return () => {
    workerSubscriptions.delete(callback);
  };
}

/**
 * Subscribes to real-time safe zone changes.
 */
export function subscribeSafeZones(callback: (zones: SafeZone[]) => void): () => void {
  zoneSubscriptions.add(callback);
  callback(getSafeZones());
  
  return () => {
    zoneSubscriptions.delete(callback);
  };
}

/**
 * Updates a single worker and recalculates their risk score.
 */
export function updateWorker(workerId: string, updates: Partial<Worker>): Worker | null {
  const workers = getWorkers();
  const index = workers.findIndex((w) => w.id === workerId);
  if (index === -1) return null;

  const current = workers[index];
  
  // Merge updates
  const merged = { ...current, ...updates, last_updated: new Date().toISOString() };

  // Recalculate risk score if temperature, humidity, job, or exposure changed
  if (
    updates.temperature !== undefined ||
    updates.humidity !== undefined ||
    updates.job_type !== undefined ||
    updates.exposure_minutes !== undefined
  ) {
    const riskEval = calculateRiskScore(
      merged.temperature,
      merged.humidity,
      merged.job_type,
      merged.exposure_minutes
    );
    merged.risk_score = riskEval.score;
    
    // Automatically set status to high-risk if risk score is high
    if (merged.status !== 'sos') {
      merged.status = riskEval.category === 'CRITICAL' || riskEval.category === 'HIGH' 
        ? 'high-risk' 
        : 'safe';
    }
  }

  workers[index] = merged;
  saveWorkers(workers);
  return merged;
}

/**
 * Triggers SOS emergency mode for a worker.
 */
export function triggerSOS(workerId: string): Worker | null {
  const workers = getWorkers();
  const worker = workers.find((w) => w.id === workerId);
  if (!worker) return null;

  const updated = updateWorker(workerId, {
    status: 'sos',
    risk_score: Math.max(worker.risk_score, 80) // SOS is high risk
  });

  return updated;
}

/**
 * Resolves SOS status for a worker back to safe.
 */
export function resolveSOS(workerId: string): Worker | null {
  const workers = getWorkers();
  const worker = workers.find((w) => w.id === workerId);
  if (!worker) return null;

  // Recalculate based on current state
  const riskEval = calculateRiskScore(
    worker.temperature,
    worker.humidity,
    worker.job_type,
    worker.exposure_minutes
  );

  const updated = updateWorker(workerId, {
    status: riskEval.category === 'CRITICAL' || riskEval.category === 'HIGH' ? 'high-risk' : 'safe'
  });

  return updated;
}

/**
 * Worker takes a cooling break: resets exposure and sets break timestamp.
 */
export function takeBreak(workerId: string): Worker | null {
  const workers = getWorkers();
  const worker = workers.find((w) => w.id === workerId);
  if (!worker) return null;

  const updated = updateWorker(workerId, {
    exposure_minutes: 0,
    last_break: new Date().toISOString()
  });

  return updated;
}

/**
 * Adds a new safe zone (e.g. added via dashboard or worker crowdsourcing).
 */
export function addSafeZone(zone: Omit<SafeZone, 'id'>): SafeZone {
  const zones = getSafeZones();
  const newZone: SafeZone = {
    ...zone,
    id: `sz-${Date.now()}`
  };
  
  zones.push(newZone);
  saveSafeZones(zones);
  return newZone;
}

/**
 * Resets the entire database to the initial seed state.
 */
export function resetDatabase() {
  if (typeof window === 'undefined') return;
  localStorage.setItem(WORKERS_KEY, JSON.stringify(INITIAL_WORKERS));
  localStorage.setItem(SAFE_ZONES_KEY, JSON.stringify(INITIAL_SAFE_ZONES));
  
  workerSubscriptions.forEach((cb) => cb(INITIAL_WORKERS));
  zoneSubscriptions.forEach((cb) => cb(INITIAL_SAFE_ZONES));
  
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'WORKERS_UPDATED', data: INITIAL_WORKERS });
    broadcastChannel.postMessage({ type: 'ZONES_UPDATED', data: INITIAL_SAFE_ZONES });
  }
}
