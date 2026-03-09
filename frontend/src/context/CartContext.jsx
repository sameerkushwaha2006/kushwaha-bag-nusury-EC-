import { createContext, useContext, useState, useEffect } from 'react';
const CartContext = createContext();
export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem('kbn_cart')) || []; } catch { return []; } });
  useEffect(() => { localStorage.setItem('kbn_cart', JSON.stringify(cart)); }, [cart]);
  const addToCart = (product, qty = 1) => {
    setCart(prev => {
      const idx = prev.findIndex(i => i._id === product._id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx].cartQty = Math.min(updated[idx].cartQty + qty, product.stock);
        return updated;
      }
      return [...prev, { ...product, cartQty: qty }];
    });
  };
  const removeFromCart = (id) => setCart(prev => prev.filter(i => i._id !== id));
  const updateQty = (id, qty) => {
    if (qty <= 0) return removeFromCart(id);
    setCart(prev => prev.map(i => i._id === id ? { ...i, cartQty: qty } : i));
  };
  const clearCart = () => setCart([]);
  const cartCount = cart.reduce((s, i) => s + i.cartQty, 0);
  const cartTotal = cart.reduce((s, i) => s + (i.discountPrice > 0 ? i.discountPrice : i.price) * i.cartQty, 0);
  const isInCart = (id) => cart.some(i => i._id === id);
  return <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQty, clearCart, cartCount, cartTotal, isInCart }}>{children}</CartContext.Provider>;
};
export const useCart = () => useContext(CartContext);
