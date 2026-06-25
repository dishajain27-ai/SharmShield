export interface Worker {
  id: string;
  name: string;
  job_type: 'Construction' | 'Labour' | 'Delivery' | 'Agriculture' | 'Mining' | 'Supervisor';
  age: number;
  current_lat: number;
  current_lng: number;
  risk_score: number;
  status: 'safe' | 'high-risk' | 'sos';
  last_break: string; // ISO string
  exposure_minutes: number;
  temperature: number;
  humidity: number;
  last_updated: string; // ISO string
  phone?: string;
}

export interface SafeZone {
  id: string;
  name: string;
  type: 'water' | 'shade' | 'clinic';
  lat: number;
  lng: number;
  description: string;
  added_by?: string;
}

// Initial Safe Zones around Connaught Place, Delhi
export const INITIAL_SAFE_ZONES: SafeZone[] = [
  {
    id: 'sz-1',
    name: 'Janpath NGO Cooling Camp',
    type: 'clinic',
    lat: 28.6304,
    lng: 77.2177,
    description: 'Air-conditioned NGO shelter with ORS solutions, beds, and first aid kits.'
  },
  {
    id: 'sz-2',
    name: 'Palika Bazaar Drinking Water Fountain',
    type: 'water',
    lat: 28.6290,
    lng: 77.2155,
    description: 'Chilled RO drinking water dispenser with disposable paper cups.'
  },
  {
    id: 'sz-3',
    name: 'Connaught Place Block-E Shaded Plaza',
    type: 'shade',
    lat: 28.6322,
    lng: 77.2190,
    description: 'Large canopy of trees with stone benches. Wind speed: moderate.'
  },
  {
    id: 'sz-4',
    name: 'Shivaji Bridge Labor Clinic',
    type: 'clinic',
    lat: 28.6265,
    lng: 77.2240,
    description: 'Government medical camp focused on heatstroke recovery and hydration.'
  },
  {
    id: 'sz-5',
    name: 'Barakhamba Road Water Kiosk',
    type: 'water',
    lat: 28.6315,
    lng: 77.2230,
    description: 'Chilled drinking water tank sponsored by Rotary Club.'
  }
];

// Initial Workers around Connaught Place, Delhi
export const INITIAL_WORKERS: Worker[] = [
  {
    id: 'worker-1',
    name: 'Ramesh Kumar',
    job_type: 'Construction',
    age: 34,
    current_lat: 28.6310,
    current_lng: 77.2185,
    risk_score: 42,
    status: 'safe',
    last_break: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45m ago
    exposure_minutes: 45,
    temperature: 42.5,
    humidity: 50,
    last_updated: new Date().toISOString(),
    phone: '+91 98765 43210'
  },
  {
    id: 'worker-2',
    name: 'Amit Singh',
    job_type: 'Delivery',
    age: 24,
    current_lat: 28.6280,
    current_lng: 77.2140,
    risk_score: 58,
    status: 'high-risk',
    last_break: new Date(Date.now() - 110 * 60 * 1000).toISOString(), // ~2h ago
    exposure_minutes: 110,
    temperature: 43.0,
    humidity: 48,
    last_updated: new Date().toISOString(),
    phone: '+91 99999 88888'
  },
  {
    id: 'worker-3',
    name: 'Sunita Devi',
    job_type: 'Labour',
    age: 41,
    current_lat: 28.6335,
    current_lng: 77.2215,
    risk_score: 30,
    status: 'safe',
    last_break: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15m ago
    exposure_minutes: 15,
    temperature: 41.0,
    humidity: 52,
    last_updated: new Date().toISOString(),
    phone: '+91 98123 45678'
  },
  {
    id: 'worker-4',
    name: 'Vikram Lal',
    job_type: 'Supervisor',
    age: 48,
    current_lat: 28.6295,
    current_lng: 77.2205,
    risk_score: 25,
    status: 'safe',
    last_break: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30m ago
    exposure_minutes: 30,
    temperature: 41.5,
    humidity: 51,
    last_updated: new Date().toISOString(),
    phone: '+91 97777 66666'
  },
  {
    id: 'worker-5',
    name: 'Karan Joshi',
    job_type: 'Construction',
    age: 29,
    current_lat: 28.6270,
    current_lng: 77.2130,
    risk_score: 82,
    status: 'sos',
    last_break: new Date(Date.now() - 180 * 60 * 1000).toISOString(), // 3h ago (Critical violation)
    exposure_minutes: 180,
    temperature: 44.0,
    humidity: 55,
    last_updated: new Date().toISOString(),
    phone: '+91 95555 44444'
  }
];
