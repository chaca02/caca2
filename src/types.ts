export type Brand = 
  | 'Toyota' 
  | 'Lexus' 
  | 'Lamborghini' 
  | 'Ferrari' 
  | 'BMW' 
  | 'Mercedes' 
  | 'Audi' 
  | 'Porsche' 
  | 'Honda' 
  | 'Hyundai' 
  | 'Tesla' 
  | 'Mitsubishi' 
  | 'Nissan' 
  | 'Mazda';

export interface Car {
  id: string;
  name: string;
  brand: Brand;
  price: number;
  image: string;
  description: string;
  features: string[];
  specs: {
    engine: string;
    power: string;
    transmission: string;
    fuelType: string;
  };
}

export interface BlogPost {
  id: string;
  title: string;
  content: string;
  author: string;
  date: string;
  image: string;
  category: string;
}

export interface User {
  uid: string;
  email: string;
  role: 'admin' | 'customer';
}
