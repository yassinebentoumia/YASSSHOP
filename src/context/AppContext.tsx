import { createContext, useContext, useEffect, useState, useRef, useCallback, type ReactNode } from 'react';
import type { User, Product, Order, PaymentRoom, ChatMessage, Transaction, Notification } from '../types';
import { storage, uid } from '../utils/storage';
import { seedProducts, seedUsers } from '../data/seed';
import { api } from '../utils/api';

interface Ctx {
  user: User | null;
  users: User[];
  products: Product[];
  orders: Order[];
  rooms: PaymentRoom[];
  messages: ChatMessage[];
  transactions: Transaction[];
  notifications: Notification[];
  cart: string[];
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (data: Omit<User, 'id' | 'role' | 'balance' | 'createdAt'>) => { ok: boolean; error?: string };
  logout: () => void;
  updateUser: (u: User) => void;
  addProduct: (p: Omit<Product, 'id'>) => void;
  updateProduct: (p: Product) => void;
  deleteProduct: (id: string) => void;
  addOrder: (o: Omit<Order, 'id' | 'createdAt'>) => Order;
  updateOrder: (o: Order) => void;
  openRoom: (r: Omit<PaymentRoom, 'id' | 'openedAt'>) => PaymentRoom;
  updateRoom: (r: PaymentRoom) => void;
  sendMessage: (m: Omit<ChatMessage, 'id' | 'timestamp' | 'read'>) => void;
  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt'>) => void;
  notify: (n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationsRead: (userId?: string) => void;
  addToCart: (id: string) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
}

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rooms, setRooms] = useState<PaymentRoom[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [cart, setCart] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const syncing = useRef(false);

  // ── Load from localStorage instantly on mount ──
  useEffect(() => {
    let u = storage.getUsers();
    if (u.length === 0) {
      storage.setUsers(seedUsers);
      u = seedUsers;
    }
    setUsers(u);

    let p = storage.getProducts();
    if (p.length === 0) {
      storage.setProducts(seedProducts);
      p = seedProducts;
    }
    setProducts(p);
    setOrders(storage.getOrders());
    setRooms(storage.getRooms());
    setMessages(storage.getMessages());
    setTransactions(storage.getTransactions());
    setNotifications(storage.getNotifications());
    setCart(storage.getCart());

    const sid = storage.getSession();
    if (sid) {
      const found = u.find((x) => x.id === sid);
      if (found) setUser(found);
    }

    // Initial API sync (background)
    syncFromApi();
  }, []);

  // ── Poll API every 2 seconds ──
  useEffect(() => {
    const iv = setInterval(() => syncFromApi(), 2000);
    return () => clearInterval(iv);
  }, []);

  // ── Refresh current user when users list changes ──
  useEffect(() => {
    if (user) {
      const fresh = users.find((u) => u.id === user.id);
      if (fresh) setUser(fresh);
    }
  }, [users]);

  // ── Sync all data from server API ──
  const syncFromApi = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    try {
      const data = await api.sync();

      if (data.users && data.users.length > 0) {
        // Server has data — pull it
        storage.setUsers(data.users);
        setUsers(data.users);
        if (data.products) { storage.setProducts(data.products); setProducts(data.products); }
        if (data.orders) { storage.setOrders(data.orders); setOrders(data.orders); }
        if (data.rooms) { storage.setRooms(data.rooms); setRooms(data.rooms); }
        if (data.messages) { storage.setMessages(data.messages); setMessages(data.messages); }
        if (data.transactions) { storage.setTransactions(data.transactions); setTransactions(data.transactions); }
        if (data.notifications) { storage.setNotifications(data.notifications); setNotifications(data.notifications); }
      } else {
        // Server empty — push local data to seed it
        const localUsers = storage.getUsers();
        const localProducts = storage.getProducts();
        if (localUsers.length > 0 || localProducts.length > 0) {
          await api.pushAll({
            users: localUsers,
            products: localProducts,
            orders: storage.getOrders(),
            rooms: storage.getRooms(),
            messages: storage.getMessages(),
            transactions: storage.getTransactions(),
            notifications: storage.getNotifications(),
          });
        }
      }
    } catch {
      // Server unavailable — localStorage already loaded, app works offline
    } finally {
      syncing.current = false;
    }
  }, []);

  // ── Push a single resource update to server ──
  const pushResource = useCallback(async (resource: string, items: any[]) => {
    try { await api.pushAll({ [resource]: items }); } catch { /* offline */ }
  }, []);

  // ── Auth ──
  const login: Ctx['login'] = useCallback((email, password) => {
    const list = storage.getUsers();
    const found = list.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!found) return { ok: false, error: 'Invalid email or password' };
    storage.setSession(found.id);
    setUser(found);
    return { ok: true };
  }, []);

  const register: Ctx['register'] = useCallback((data) => {
    const list = storage.getUsers();
    if (list.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
      return { ok: false, error: 'Email already registered' };
    }
    const newUser: User = {
      ...data,
      id: uid(),
      role: 'user',
      balance: 0,
      createdAt: Date.now(),
    };
    const next = [...list, newUser];
    storage.setUsers(next);
    storage.setSession(newUser.id);
    setUsers(next);
    setUser(newUser);
    // Push to server
    api.post('users', newUser).catch(() => {});
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    storage.setSession(null);
    setUser(null);
  }, []);

  // ── Users ──
  const updateUser: Ctx['updateUser'] = useCallback((u) => {
    const list = storage.getUsers();
    const next = list.map((x) => (x.id === u.id ? u : x));
    storage.setUsers(next);
    setUsers(next);
    if (user?.id === u.id) setUser(u);
    pushResource('users', next);
  }, [user, pushResource]);

  // ── Products ──
  const addProduct: Ctx['addProduct'] = useCallback((p) => {
    const list = storage.getProducts();
    const item: Product = { ...p, id: uid() };
    const next = [item, ...list];
    storage.setProducts(next);
    setProducts(next);
    pushResource('products', next);
  }, [pushResource]);

  const updateProduct: Ctx['updateProduct'] = useCallback((p) => {
    const list = storage.getProducts();
    const next = list.map((x) => (x.id === p.id ? p : x));
    storage.setProducts(next);
    setProducts(next);
    pushResource('products', next);
  }, [pushResource]);

  const deleteProduct: Ctx['deleteProduct'] = useCallback((id) => {
    const next = storage.getProducts().filter((p) => p.id !== id);
    storage.setProducts(next);
    setProducts(next);
    pushResource('products', next);
  }, [pushResource]);

  // ── Orders ──
  const addOrder: Ctx['addOrder'] = useCallback((o) => {
    const list = storage.getOrders();
    const item: Order = { ...o, id: uid(), createdAt: Date.now() };
    const next = [item, ...list];
    storage.setOrders(next);
    setOrders(next);
    pushResource('orders', next);
    return item;
  }, [pushResource]);

  const updateOrder: Ctx['updateOrder'] = useCallback((o) => {
    const list = storage.getOrders();
    const next = list.map((x) => (x.id === o.id ? o : x));
    storage.setOrders(next);
    setOrders(next);
    pushResource('orders', next);
  }, [pushResource]);

  // ── Rooms ──
  const openRoom: Ctx['openRoom'] = useCallback((r) => {
    const list = storage.getRooms();
    const item: PaymentRoom = { ...r, id: uid(), openedAt: Date.now() };
    const next = [item, ...list];
    storage.setRooms(next);
    setRooms(next);
    pushResource('rooms', next);
    return item;
  }, [pushResource]);

  const updateRoom: Ctx['updateRoom'] = useCallback((r) => {
    const list = storage.getRooms();
    const next = list.map((x) => (x.id === r.id ? r : x));
    storage.setRooms(next);
    setRooms(next);
    pushResource('rooms', next);
  }, [pushResource]);

  // ── Messages ──
  const sendMessage: Ctx['sendMessage'] = useCallback((m) => {
    const list = storage.getMessages();
    const item: ChatMessage = { ...m, id: uid(), timestamp: Date.now(), read: false };
    const next = [...list, item];
    storage.setMessages(next);
    setMessages(next);
    pushResource('messages', next);
  }, [pushResource]);

  // ── Transactions ──
  const addTransaction: Ctx['addTransaction'] = useCallback((t) => {
    const list = storage.getTransactions();
    const item: Transaction = { ...t, id: uid(), createdAt: Date.now() };
    const next = [item, ...list];
    storage.setTransactions(next);
    setTransactions(next);
    pushResource('transactions', next);
  }, [pushResource]);

  // ── Notifications ──
  const notify: Ctx['notify'] = useCallback((n) => {
    const list = storage.getNotifications();
    const item: Notification = { ...n, id: uid(), createdAt: Date.now(), read: false };
    const next = [item, ...list];
    storage.setNotifications(next);
    setNotifications(next);
    pushResource('notifications', next);
  }, [pushResource]);

  const markNotificationsRead: Ctx['markNotificationsRead'] = useCallback((userId) => {
    const list = storage.getNotifications().map((n) => {
      if (userId && n.userId === userId) return { ...n, read: true };
      if (!userId && !n.userId) return { ...n, read: true };
      return n;
    });
    storage.setNotifications(list);
    setNotifications(list);
    pushResource('notifications', list);
  }, [pushResource]);

  // ── Cart (local only — per device) ──
  const addToCart: Ctx['addToCart'] = useCallback((id) => {
    const next = Array.from(new Set([...cart, id]));
    storage.setCart(next);
    setCart(next);
  }, [cart]);

  const removeFromCart: Ctx['removeFromCart'] = useCallback((id) => {
    const next = cart.filter((c) => c !== id);
    storage.setCart(next);
    setCart(next);
  }, [cart]);

  const clearCart = useCallback(() => {
    storage.setCart([]);
    setCart([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user, users, products, orders, rooms, messages, transactions, notifications, cart,
        login, register, logout, updateUser,
        addProduct, updateProduct, deleteProduct,
        addOrder, updateOrder, openRoom, updateRoom,
        sendMessage, addTransaction, notify, markNotificationsRead,
        addToCart, removeFromCart, clearCart,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
