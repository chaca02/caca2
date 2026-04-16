import { Car, BlogPost } from './types';

export const CARS: Car[] = [
  {
    id: '1',
    name: 'Avanza Veloz',
    brand: 'Toyota',
    price: 290000000,
    image: 'https://images.unsplash.com/photo-1621135802920-133df287f89c?auto=format&fit=crop&q=80&w=800',
    description: 'The all-new Avanza Veloz comes with a modern design and advanced safety features.',
    features: ['Toyota Safety Sense', 'Wireless Charger', '9-inch Display'],
    specs: {
      engine: '1.5L 4-Cylinder',
      power: '106 PS',
      transmission: 'CVT',
      fuelType: 'Petrol'
    }
  },
  {
    id: '2',
    name: 'Lexus LC 500',
    brand: 'Lexus',
    price: 4290000000,
    image: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=800',
    description: 'A masterpiece of engineering and design, the LC 500 offers unparalleled luxury and performance.',
    features: ['Mark Levinson Audio', 'Lexus Safety System+', 'Heated Seats'],
    specs: {
      engine: '5.0L V8',
      power: '471 HP',
      transmission: '10-Speed Automatic',
      fuelType: 'Petrol'
    }
  },
  {
    id: '3',
    name: 'Aventador SVJ',
    brand: 'Lamborghini',
    price: 12000000000,
    image: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&q=80&w=800',
    description: 'The Aventador SVJ is the pinnacle of Lamborghini performance, designed for the track and the road.',
    features: ['ALA 2.0', 'Carbon Fiber Chassis', 'Four-Wheel Steering'],
    specs: {
      engine: '6.5L V12',
      power: '770 CV',
      transmission: '7-Speed ISR',
      fuelType: 'Petrol'
    }
  },
  {
    id: '4',
    name: 'Porsche 911 GT3',
    brand: 'Porsche',
    price: 5500000000,
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800',
    description: 'The Porsche 911 GT3 is a high-performance homologation model of the Porsche 911 sports car.',
    features: ['Rear-Wheel Drive', 'Naturally Aspirated Engine', 'Lightweight Construction'],
    specs: {
      engine: '4.0L Flat-6',
      power: '502 HP',
      transmission: '7-Speed PDK',
      fuelType: 'Petrol'
    }
  },
  {
    id: '5',
    name: 'Tesla Model S Plaid',
    brand: 'Tesla',
    price: 2500000000,
    image: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=800',
    description: 'Model S Plaid has the quickest acceleration of any production vehicle ever.',
    features: ['Tri-Motor AWD', 'Autopilot', '17-inch Cinematic Display'],
    specs: {
      engine: 'Electric Motors',
      power: '1,020 HP',
      transmission: 'Single Speed',
      fuelType: 'Electric'
    }
  },
  {
    id: '6',
    name: 'BMW M4 Competition',
    brand: 'BMW',
    price: 2400000000,
    image: 'https://images.unsplash.com/photo-1617814076668-8dfc6fe15920?auto=format&fit=crop&q=80&w=800',
    description: 'The BMW M4 Competition is a high-performance version of the BMW 4 Series.',
    features: ['M xDrive', 'Carbon Bucket Seats', 'Drift Analyzer'],
    specs: {
      engine: '3.0L Twin-Turbo I6',
      power: '503 HP',
      transmission: '8-Speed Automatic',
      fuelType: 'Petrol'
    }
  },
  {
    id: '7',
    name: 'Honda Civic Type R',
    brand: 'Honda',
    price: 1200000000,
    image: 'https://images.unsplash.com/photo-1606148491844-02fa10c06941?auto=format&fit=crop&q=80&w=800',
    description: 'The ultimate front-wheel-drive performance machine.',
    features: ['VTEC Turbo', 'Adaptive Dampers', 'LogR Data Logger'],
    specs: {
      engine: '2.0L Turbo I4',
      power: '315 HP',
      transmission: '6-Speed Manual',
      fuelType: 'Petrol'
    }
  }
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: '1',
    title: 'Tips Merawat Mobil Agar Tetap Prima',
    content: 'Merawat mobil secara rutin adalah kunci untuk menjaga performa dan nilai jual mobil Anda. Pastikan untuk mengganti oli secara teratur, mengecek tekanan ban, dan membersihkan interior secara berkala.',
    author: 'Admin Chaa',
    date: '2024-03-20',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&q=80&w=800',
    category: 'Maintenance'
  },
  {
    id: '2',
    title: 'Mengenal Jenis-Jenis Mobil Toyota',
    content: 'Toyota memiliki berbagai jenis mobil mulai dari MPV seperti Avanza, SUV seperti Fortuner, hingga sedan seperti Camry. Setiap jenis dirancang untuk kebutuhan yang berbeda.',
    author: 'Admin Chaa',
    date: '2024-03-18',
    image: 'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?auto=format&fit=crop&q=80&w=800',
    category: 'Guide'
  }
];
