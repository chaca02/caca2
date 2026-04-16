/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Car as CarIcon, 
  BookOpen, 
  User, 
  Settings, 
  ChevronRight, 
  Star,
  Shield,
  Zap,
  Menu,
  X,
  LogOut,
  AlertCircle,
  MessageCircle,
  Send
} from 'lucide-react';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  doc, 
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  orderBy
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { CARS as INITIAL_CARS, BLOG_POSTS as INITIAL_BLOGS } from './constants';
import { Car, BlogPost, Brand } from './types';

// Error Boundary Component
function ErrorDisplay({ error }: { error: string }) {
  let message = "An unexpected error occurred.";
  try {
    const parsed = JSON.parse(error);
    if (parsed.error && parsed.error.includes("insufficient permissions")) {
      message = "You don't have permission to perform this action.";
    }
  } catch (e) {
    message = error;
  }

  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700">
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
      <div>
        <p className="font-bold">Error</p>
        <p className="text-sm opacity-90">{message}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<Brand | 'All'>('All');
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  const [view, setView] = useState<'home' | 'blog' | 'admin' | 'brands'>('home');
  const [cars, setCars] = useState<Car[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [messages, setMessages] = useState<{ text: string, isUser: boolean, timestamp: Date }[]>([
    { text: "Halo! Selamat datang di Chaa Show. Ada yang bisa kami bantu?", isUser: false, timestamp: new Date() }
  ]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        // Check if user is admin in Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists() && userDoc.data().role === 'admin') {
            setIsAdmin(true);
          } else if (firebaseUser.email === 'cacadara02@gmail.com') {
            // Bootstrap admin
            setIsAdmin(true);
            await setDoc(doc(db, 'users', firebaseUser.uid), {
              email: firebaseUser.email,
              role: 'admin'
            });
          } else {
            setIsAdmin(false);
          }
        } catch (err) {
          console.error("Error checking admin status:", err);
        }
      } else {
        setIsAdmin(false);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Data Listeners
  useEffect(() => {
    if (!isAuthReady) return;

    const carsUnsubscribe = onSnapshot(collection(db, 'cars'), (snapshot) => {
      const carsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Car));
      setCars(carsData.length > 0 ? carsData : INITIAL_CARS);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'cars');
    });

    const blogsUnsubscribe = onSnapshot(collection(db, 'blogPosts'), (snapshot) => {
      const blogsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BlogPost));
      setBlogs(blogsData.length > 0 ? blogsData : INITIAL_BLOGS);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'blogPosts');
    });

    return () => {
      carsUnsubscribe();
      blogsUnsubscribe();
    };
  }, [isAuthReady]);

  const filteredCars = useMemo(() => {
    return cars.filter(car => {
      const matchesSearch = car.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           car.brand.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesBrand = selectedBrand === 'All' || car.brand === selectedBrand;
      return matchesSearch && matchesBrand;
    });
  }, [searchQuery, selectedBrand, cars]);

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setShowLogin(false);
      toast.success('Logged in successfully');
    } catch (err) {
      toast.error('Login failed');
      console.error(err);
    }
  };

  const handleAdminCodeLogin = () => {
    if (adminCode === '0212') {
      setIsAdmin(true);
      setShowLogin(false);
      toast.success('Welcome back, Admin!');
      
      // If user is logged in, also upgrade their role in Firestore for persistence
      if (user) {
        upgradeToAdmin(user.uid);
      }
    } else {
      toast.error('Invalid admin code');
    }
  };

  const upgradeToAdmin = async (uid: string) => {
    try {
      await updateDoc(doc(db, 'users', uid), { role: 'admin' });
      setIsAdmin(true);
      setShowLogin(false);
      toast.success('Welcome back, Admin!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setView('home');
      toast.info('Logged out');
    } catch (err) {
      toast.error('Logout failed');
    }
  };

  const handleSendMessage = (text: string = chatMessage) => {
    const messageText = typeof text === 'string' ? text : chatMessage;
    if (!messageText.trim()) return;
    
    const userMsg = { text: messageText, isUser: true, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setChatMessage('');

    // Simulate bot response
    setTimeout(() => {
      setMessages(prev => [...prev, { 
        text: "Terima kasih atas pesan Anda! Tim kami akan segera menghubungi Anda untuk proses pemesanan lebih lanjut.", 
        isUser: false, 
        timestamp: new Date() 
      }]);
    }, 1000);
  };

  const handleOrderCar = (carName: string) => {
    const orderText = `Halo, saya ingin memesan mobil ${carName}. Mohon info lebih lanjut.`;
    setIsChatOpen(true);
    // Use a small timeout to ensure state updates if needed
    setTimeout(() => {
      handleSendMessage(orderText);
    }, 100);
  };

  const brands: (Brand | 'All')[] = [
    'All', 
    'Toyota', 
    'Lexus', 
    'Lamborghini', 
    'Ferrari', 
    'BMW', 
    'Mercedes', 
    'Audi', 
    'Porsche', 
    'Honda', 
    'Hyundai', 
    'Tesla', 
    'Mitsubishi', 
    'Nissan', 
    'Mazda'
  ];

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
        <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1a1a1a] font-sans">
      <Toaster position="top-center" />
      
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
              <CarIcon className="text-white w-6 h-6" />
            </div>
            <span className="text-2xl font-bold tracking-tighter">CHAA SHOW</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <button 
              onClick={() => setView('home')}
              className={`text-sm font-medium transition-colors ${view === 'home' ? 'text-black' : 'text-gray-500 hover:text-black'}`}
            >
              Showroom
            </button>
            <button 
              onClick={() => setView('brands')}
              className={`text-sm font-medium transition-colors ${view === 'brands' ? 'text-black' : 'text-gray-500 hover:text-black'}`}
            >
              Brands
            </button>
            <button 
              onClick={() => setView('blog')}
              className={`text-sm font-medium transition-colors ${view === 'blog' ? 'text-black' : 'text-gray-500 hover:text-black'}`}
            >
              Blog & Tips
            </button>
            {isAdmin && (
              <button 
                onClick={() => setView('admin')}
                className={`text-sm font-medium transition-colors ${view === 'admin' ? 'text-black' : 'text-gray-500 hover:text-black'}`}
              >
                Management
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search cars..." 
                className="pl-10 w-64 bg-gray-50 border-none focus-visible:ring-1 focus-visible:ring-black"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            {user ? (
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="hidden sm:inline-flex">
                  {isAdmin ? 'Admin' : 'Customer'}
                </Badge>
                <Button variant="ghost" size="icon" onClick={handleLogout}>
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            ) : (
              <Dialog open={showLogin} onOpenChange={setShowLogin}>
                <DialogTrigger asChild>
                  <Button variant="default" className="bg-black text-white hover:bg-gray-800 rounded-full px-6">
                    Login
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Welcome to Chaa Show</DialogTitle>
                    <DialogDescription>
                      Login to your account or enter admin code.
                    </DialogDescription>
                  </DialogHeader>
                  <Tabs defaultValue="customer" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="customer">Customer</TabsTrigger>
                      <TabsTrigger value="admin">Admin</TabsTrigger>
                    </TabsList>
                    <TabsContent value="customer" className="space-y-4 py-4">
                      <Button className="w-full bg-black flex items-center gap-2" onClick={handleGoogleLogin}>
                        <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google" />
                        Login with Google
                      </Button>
                    </TabsContent>
                    <TabsContent value="admin" className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Admin Access Code</label>
                        <Input 
                          type="password" 
                          placeholder="Masukkan kode admin (0212)" 
                          value={adminCode}
                          onChange={(e) => setAdminCode(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAdminCodeLogin()}
                        />
                      </div>
                      <Button className="w-full bg-black" onClick={handleAdminCodeLogin}>Masuk Sebagai Admin</Button>
                      <p className="text-[10px] text-gray-400 text-center">Gunakan kode 0212 untuk akses manajemen.</p>
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {error && <ErrorDisplay error={error} />}
        
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              {/* Hero Section */}
              <section className="relative h-[500px] rounded-3xl overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=1920" 
                  alt="Hero" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent flex flex-col justify-center px-12 text-white">
                  <motion.h1 
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-6xl font-bold tracking-tighter mb-4"
                  >
                    DRIVE THE<br />FUTURE TODAY
                  </motion.h1>
                  <motion.p 
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-lg text-gray-300 max-w-md mb-8"
                  >
                    Experience luxury and performance with our curated collection of premium vehicles. From daily drivers to supercars.
                  </motion.p>
                  <motion.div
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <Button size="lg" className="bg-white text-black hover:bg-gray-200 rounded-full px-8" onClick={() => document.getElementById('showroom')?.scrollIntoView({ behavior: 'smooth' })}>
                      Explore Collection
                    </Button>
                  </motion.div>
                </div>
              </section>

              {/* Brand Filter */}
              <section id="showroom" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold tracking-tight">Browse by Brand</h2>
                  <Button variant="link" className="text-gray-500" onClick={() => setView('brands')}>View All Brands</Button>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
                  {brands.slice(0, 8).map((brand) => (
                    <Button
                      key={brand}
                      variant={selectedBrand === brand ? 'default' : 'outline'}
                      className={`rounded-full px-6 transition-all ${selectedBrand === brand ? 'bg-black text-white' : 'hover:border-black'}`}
                      onClick={() => setSelectedBrand(brand)}
                    >
                      {brand}
                    </Button>
                  ))}
                  <Button variant="outline" className="rounded-full px-6" onClick={() => setView('brands')}>
                    More...
                  </Button>
                </div>
              </section>

              {/* Car Grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredCars.map((car, index) => (
                  <motion.div
                    key={car.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="group overflow-hidden border-none shadow-sm hover:shadow-xl transition-all duration-300 rounded-2xl">
                      <div className="relative h-64 overflow-hidden">
                        <img 
                          src={car.image} 
                          alt={car.name} 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-4 right-4">
                          <Badge className="bg-white/90 text-black backdrop-blur-sm border-none">
                            {car.brand}
                          </Badge>
                        </div>
                      </div>
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-xl font-bold">{car.name}</CardTitle>
                            <CardDescription className="text-sm font-medium text-gray-500">
                              {car.specs.engine} • {car.specs.transmission}
                            </CardDescription>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold">Rp {(car.price / 1000000).toFixed(1)}M</p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-4 mt-2">
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <Zap className="w-3 h-3" /> {car.specs.power}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <Shield className="w-3 h-3" /> Safety System
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="pt-0 flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" className="flex-1 border-black hover:bg-black hover:text-white rounded-xl">
                              Details
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle className="text-3xl font-bold">{car.name}</DialogTitle>
                              <DialogDescription>Premium {car.brand} Experience</DialogDescription>
                            </DialogHeader>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4">
                              <div className="space-y-4">
                                <img 
                                  src={car.image} 
                                  alt={car.name} 
                                  className="w-full rounded-2xl object-cover aspect-video"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Engine</p>
                                    <p className="font-semibold">{car.specs.engine}</p>
                                  </div>
                                  <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Power</p>
                                    <p className="font-semibold">{car.specs.power}</p>
                                  </div>
                                  <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Transmission</p>
                                    <p className="font-semibold">{car.specs.transmission}</p>
                                  </div>
                                  <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Fuel</p>
                                    <p className="font-semibold">{car.specs.fuelType}</p>
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-6">
                                <div>
                                  <h4 className="font-bold mb-2">Description</h4>
                                  <p className="text-gray-600 leading-relaxed">{car.description}</p>
                                </div>
                                <div>
                                  <h4 className="font-bold mb-2">Key Features</h4>
                                  <ul className="grid grid-cols-1 gap-2">
                                    {car.features.map((feature, i) => (
                                      <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                                        <div className="w-1.5 h-1.5 bg-black rounded-full" />
                                        {feature}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="pt-4">
                                  <p className="text-3xl font-bold mb-4">Rp {car.price.toLocaleString('id-ID')}</p>
                                  <Button 
                                    className="w-full bg-black h-12 text-lg rounded-xl"
                                    onClick={() => handleOrderCar(car.name)}
                                  >
                                    Pesan Sekarang
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button 
                          className="flex-1 bg-black text-white rounded-xl"
                          onClick={() => handleOrderCar(car.name)}
                        >
                          Pesan
                        </Button>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
              </section>
            </motion.div>
          )}

          {view === 'brands' && (
            <motion.div
              key="brands"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <h1 className="text-5xl font-bold tracking-tighter">OUR BRANDS</h1>
                <p className="text-gray-500">Explore our extensive collection of world-class automotive brands. From everyday reliability to exotic performance.</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {brands.map((brand) => (
                  <motion.div
                    key={brand}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Card 
                      className={`cursor-pointer border-none shadow-sm hover:shadow-md transition-all rounded-2xl p-8 flex flex-col items-center justify-center gap-4 ${selectedBrand === brand ? 'bg-black text-white' : 'bg-white hover:bg-gray-50'}`}
                      onClick={() => {
                        setSelectedBrand(brand);
                        setView('home');
                        setTimeout(() => {
                          document.getElementById('showroom')?.scrollIntoView({ behavior: 'smooth' });
                        }, 100);
                      }}
                    >
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${selectedBrand === brand ? 'bg-white/20' : 'bg-gray-100'}`}>
                        <CarIcon className="w-6 h-6" />
                      </div>
                      <span className="font-bold tracking-tight text-center">{brand}</span>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {view === 'blog' && (
            <motion.div
              key="blog"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <h1 className="text-5xl font-bold tracking-tighter">CHAA BLOG</h1>
                <p className="text-gray-500">Discover tips, tricks, and guides to keep your vehicle in top condition and learn more about your favorite brands.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                {blogs.map((post, index) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <article className="group cursor-pointer space-y-6">
                      <div className="relative h-80 overflow-hidden rounded-3xl">
                        <img 
                          src={post.image} 
                          alt={post.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-6 left-6">
                          <Badge className="bg-white text-black px-4 py-1.5 text-xs font-bold uppercase tracking-wider">
                            {post.category}
                          </Badge>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center gap-4 text-xs font-bold text-gray-400 uppercase tracking-widest">
                          <span>{post.author}</span>
                          <div className="w-1 h-1 bg-gray-300 rounded-full" />
                          <span>{post.date}</span>
                        </div>
                        <h2 className="text-3xl font-bold leading-tight group-hover:underline decoration-2 underline-offset-4">
                          {post.title}
                        </h2>
                        <p className="text-gray-500 line-clamp-3 leading-relaxed">
                          {post.content}
                        </p>
                        <Button variant="link" className="p-0 h-auto text-black font-bold flex items-center gap-2">
                          READ FULL ARTICLE <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </article>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {view === 'admin' && isAdmin && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-4xl font-bold tracking-tighter">MANAGEMENT</h1>
                  <p className="text-gray-500">Manage your showroom inventory and blog posts.</p>
                </div>
                <div className="flex gap-3">
                  <Button className="bg-black rounded-xl">Add New Car</Button>
                  <Button variant="outline" className="rounded-xl">New Blog Post</Button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 border-none shadow-sm rounded-2xl overflow-hidden">
                  <CardHeader>
                    <CardTitle>Inventory Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {cars.map(car => (
                        <div key={car.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-4">
                            <img src={car.image} className="w-16 h-12 object-cover rounded-lg" referrerPolicy="no-referrer" />
                            <div>
                              <p className="font-bold">{car.name}</p>
                              <p className="text-xs text-gray-500">{car.brand}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">Edit</Button>
                            <Button variant="ghost" size="sm" className="text-red-500" onClick={async () => {
                              if (confirm('Are you sure?')) {
                                try {
                                  await deleteDoc(doc(db, 'cars', car.id));
                                  toast.success('Car deleted');
                                } catch (err) {
                                  handleFirestoreError(err, OperationType.DELETE, `cars/${car.id}`);
                                }
                              }
                            }}>Delete</Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-8">
                  <Card className="border-none shadow-sm rounded-2xl">
                    <CardHeader>
                      <CardTitle>Quick Stats</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500">Total Cars</span>
                        <span className="font-bold text-xl">{cars.length}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500">Total Brands</span>
                        <span className="font-bold text-xl">6</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500">Blog Posts</span>
                        <span className="font-bold text-xl">{blogs.length}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 mt-20 py-12 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                <CarIcon className="text-white w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tighter">CHAA SHOW</span>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed">
              Your trusted partner for premium luxury vehicles. Excellence in every drive.
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-4">Showroom</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li className="hover:text-black cursor-pointer">New Arrivals</li>
              <li className="hover:text-black cursor-pointer">Pre-owned</li>
              <li className="hover:text-black cursor-pointer">Special Offers</li>
              <li className="hover:text-black cursor-pointer">Financing</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4">Resources</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li className="hover:text-black cursor-pointer">Maintenance Tips</li>
              <li className="hover:text-black cursor-pointer">Car Guides</li>
              <li className="hover:text-black cursor-pointer">Brand History</li>
              <li className="hover:text-black cursor-pointer">Safety Tech</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4">Contact</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li>info@chaashow.com</li>
              <li>+62 812 3456 7890</li>
              <li>Jakarta, Indonesia</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-gray-400">© 2024 CHAA SHOW. All rights reserved.</p>
          <div className="flex gap-6 text-xs text-gray-400">
            <span className="hover:text-black cursor-pointer">Privacy Policy</span>
            <span className="hover:text-black cursor-pointer">Terms of Service</span>
          </div>
        </div>
      </footer>

      {/* Floating Chat Widget */}
      <div className="fixed bottom-6 right-6 z-[100]">
        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 20 }}
              className="absolute bottom-20 right-0 w-[350px] h-[500px] bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col"
            >
              {/* Chat Header */}
              <div className="bg-black p-6 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <CarIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Chaa Show Assistant</p>
                    <p className="text-[10px] text-gray-400">Online • Siap membantu</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={() => setIsChatOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {/* Chat Messages */}
              <ScrollArea className="flex-1 p-6">
                <div className="space-y-4">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${
                        msg.isUser 
                          ? 'bg-black text-white rounded-tr-none' 
                          : 'bg-gray-100 text-gray-800 rounded-tl-none'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              {/* Chat Input */}
              <div className="p-4 border-t border-gray-100 bg-gray-50 flex gap-2">
                <Input 
                  placeholder="Ketik pesan..." 
                  className="bg-white border-none focus-visible:ring-1 focus-visible:ring-black"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                />
                <Button size="icon" className="bg-black shrink-0" onClick={() => handleSendMessage()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Button 
          size="icon" 
          className="w-16 h-16 rounded-full bg-black shadow-xl hover:scale-110 transition-transform"
          onClick={() => setIsChatOpen(!isChatOpen)}
        >
          {isChatOpen ? <X className="w-7 h-7" /> : <MessageCircle className="w-7 h-7" />}
        </Button>
      </div>
    </div>
  );
}
