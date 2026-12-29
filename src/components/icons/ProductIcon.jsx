import React from 'react';
import {
  Laptop,
  Headphones,
  Shirt,
  Footprints,
  Home,
  Dumbbell,
  Coffee,
  Sparkles,
  Package,
  Smartphone,
  Tv,
  Watch,
  Camera,
  Gamepad2,
  Book,
  Pill,
  Baby,
  Dog,
  Car,
  Wrench
} from 'lucide-react';

// Map product categories to Lucide icons
const getCategoryIcon = (category) => {
  if (!category) return Package;

  const cat = category.toLowerCase();

  // Electronics
  if (cat.includes('electronic') || cat.includes('laptop') || cat.includes('computer')) return Laptop;
  if (cat.includes('phone') || cat.includes('mobile') || cat.includes('cell')) return Smartphone;
  if (cat.includes('audio') || cat.includes('headphone') || cat.includes('earbuds')) return Headphones;
  if (cat.includes('tv') || cat.includes('television') || cat.includes('monitor')) return Tv;
  if (cat.includes('watch') || cat.includes('wearable')) return Watch;
  if (cat.includes('camera') || cat.includes('photo')) return Camera;
  if (cat.includes('game') || cat.includes('gaming') || cat.includes('console')) return Gamepad2;

  // Apparel
  if (cat.includes('apparel') || cat.includes('clothing') || cat.includes('shirt') || cat.includes('dress')) return Shirt;
  if (cat.includes('shoe') || cat.includes('footwear') || cat.includes('sneaker')) return Footprints;

  // Home
  if (cat.includes('home') || cat.includes('kitchen') || cat.includes('furniture')) return Home;
  if (cat.includes('tool') || cat.includes('hardware')) return Wrench;

  // Sports & Fitness
  if (cat.includes('sport') || cat.includes('fitness') || cat.includes('exercise') || cat.includes('gym')) return Dumbbell;

  // Food & Beverage
  if (cat.includes('food') || cat.includes('beverage') || cat.includes('drink') || cat.includes('grocery')) return Coffee;
  if (cat.includes('supplement') || cat.includes('vitamin') || cat.includes('health') || cat.includes('medicine')) return Pill;

  // Beauty
  if (cat.includes('beauty') || cat.includes('cosmetic') || cat.includes('skincare')) return Sparkles;

  // Other categories
  if (cat.includes('book') || cat.includes('media')) return Book;
  if (cat.includes('baby') || cat.includes('infant') || cat.includes('kid')) return Baby;
  if (cat.includes('pet') || cat.includes('animal')) return Dog;
  if (cat.includes('auto') || /\bcars?\b/.test(cat) || cat.includes('vehicle')) return Car;

  return Package;
};

const ProductIcon = ({ category, size = 24, className = '' }) => {
  const Icon = getCategoryIcon(category);
  return <Icon size={size} className={className} />;
};

export default ProductIcon;
