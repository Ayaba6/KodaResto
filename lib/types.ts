export type Restaurant = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  cuisine: string | null;
  city: string;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  logo_url: string | null;
  cover_url: string | null;
  opening_hours: string | null;
  delivery_fee: number;
  min_order: number;
  accepts_delivery: boolean;
  accepts_pickup: boolean;
  is_open: boolean;
  status: 'pending' | 'active' | 'suspended';
  plan: string;
  created_at: string;
};

export type Category = { id: string; restaurant_id: string; name: string; position: number };

export type MenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
};

export type DailyMenu = {
  id: string;
  restaurant_id: string;
  menu_date: string;
  title: string | null;
  note: string | null;
  is_published: boolean;
};

export type DailyMenuItem = {
  daily_menu_id: string;
  menu_item_id: string;
  special_price: number | null;
  quantity_available: number | null;
};

export type Driver = {
  id: string;
  restaurant_id: string;
  full_name: string;
  phone: string;
  access_token: string;
  is_active: boolean;
};

export type OrderStatus =
  | 'nouvelle' | 'acceptee' | 'en_preparation' | 'prete' | 'en_livraison' | 'livree' | 'annulee';

export type OrderItem = {
  id?: string;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type Order = {
  id: string;
  restaurant_id: string;
  order_number: number;
  tracking_code: string;
  customer_name: string;
  customer_phone: string;
  order_type: 'delivery' | 'pickup';
  delivery_address: string | null;
  note: string | null;
  status: OrderStatus;
  payment_method: 'especes' | 'mobile_money';
  payment_status: 'en_attente' | 'paye';
  subtotal: number;
  delivery_fee: number;
  total: number;
  driver_id: string | null;
  delivery_lat: number | null;
  delivery_lng: number | null;
  delivery_accuracy: number | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
};
