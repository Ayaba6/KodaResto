'use client';

import { createContext, useContext } from 'react';
import type { Restaurant } from '@/lib/types';

const Ctx = createContext<{ restaurant: Restaurant; role: string } | null>(null);

export function RestaurantProvider({ restaurant, role, children }: { restaurant: Restaurant; role: string; children: React.ReactNode }) {
  return <Ctx.Provider value={{ restaurant, role }}>{children}</Ctx.Provider>;
}

export function useRestaurant() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRestaurant doit être utilisé dans le tableau de bord');
  return v;
}
