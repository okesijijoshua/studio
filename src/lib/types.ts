
export type Product = {
  id: string;
  name: string;
  description: string;
  vibeCheck?: string;
  price: number; // Stored in NGN (default currency)
  image: string;
  category: 'Perfume' | 'Perfume Oil' | 'Accessory';
  perfumeType?: 'Dekemi' | 'Designer' | 'Signature' | 'Mini';
  perfumeOilAudience?: 'Him' | 'Her' | 'Unisex';
  brand: string;
  notes?: 'Woody' | 'Floral' | 'Oriental' | 'Fresh' | 'Spicy';
  discount?: number; // Discount percentage
  details?: {
    size?: string;
    color?: string;
    material?: string;
  };
};

export type Testimonial = {
  id: string;
  name: string;
  rating: number;
  review: string;
  avatar?: string;
};

export type CartItem = {
  product: Product;
  quantity: number;
};
