import { subDays, formatISO } from 'date-fns';

export type RawMaterialData = {
  id: number;
  date: string;
  product: string;
  client: string;
  provider: string;
  origin: string;
  protein: number;
  moisture: number;
  fat: number;
  fiber: number;
  ash: number;
  starch: number;
  calcium: number;
  phosphorus: number;
};

// A simple seeded PRNG (mulberry32) to ensure consistent data between server and client
function createSeededRandom(seed: number) {
    return function() {
        let t = seed += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

const random = createSeededRandom(42); // Using a fixed seed
const referenceDate = new Date('2024-07-26T12:00:00Z'); // Using a fixed date to prevent hydration errors

const products = ['Corn', 'Soybean Meal', 'Wheat', 'Barley'];
const clients = ['AgroCorp', 'FarmFresh', 'NutriFeeds', 'GreenPastures'];
const providers = ['Global Grains', 'SunValley Farms', 'Harvest Co.', 'GrainTrust'];
const origins = ['USA', 'Brazil', 'Argentina', 'Canada', 'Ukraine'];

const getRandomElement = <T,>(arr: T[]): T => arr[Math.floor(random() * arr.length)];
const getRandomNumber = (min: number, max: number, precision: number = 2): number => {
  return parseFloat((random() * (max - min) + min).toFixed(precision));
};

export const mockData: RawMaterialData[] = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  date: formatISO(subDays(referenceDate, Math.floor(random() * 90))),
  product: getRandomElement(products),
  client: getRandomElement(clients),
  provider: getRandomElement(providers),
  origin: getRandomElement(origins),
  protein: getRandomNumber(8, 25),
  moisture: getRandomNumber(10, 15),
  fat: getRandomNumber(2, 8),
  fiber: getRandomNumber(2, 10),
  ash: getRandomNumber(1, 5),
  starch: getRandomNumber(50, 75),
  calcium: getRandomNumber(0.01, 0.1),
  phosphorus: getRandomNumber(0.2, 0.5),
}));

export const uniqueValues = {
  products: [...new Set(mockData.map(d => d.product))].sort(),
  clients: [...new Set(mockData.map(d => d.client))].sort(),
  providers: [...new Set(mockData.map(d => d.provider))].sort(),
  origins: [...new Set(mockData.map(d => d.origin))].sort(),
};
