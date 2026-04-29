import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext(null);

const BASE_URL = "https://virtualqueue-api-dnheefbsbwhtapfj.koreacentral-01.azurewebsites.net/api";

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
  const saved = localStorage.getItem("queueless_user");
  return saved ? JSON.parse(saved) : null;
});
  const [cafeterias, setCafeterias] = useState([]);
  const [menus, setMenus] = useState({});
  const [orders, setOrders] = useState([]);
  const [toasts, setToasts] = useState([]);

  // ── LOAD CAFETERIAS ─────────────────────────────
  useEffect(() => {
    fetch(`${BASE_URL}/getCafeterias`)
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (data.cafeterias || []);
        setCafeterias(list);
      })
      .catch(err => {
        console.error("Cafeteria fetch error:", err);
        setCafeterias([]);
      });
  }, []);

  // ── LOAD MENU ───────────────────────────────────
  const loadMenu = async (cafeId) => {
    try {
      const res = await fetch(`${BASE_URL}/getMenuItems?cafeId=${cafeId}`);
      const data = await res.json();

      const menuList = Array.isArray(data) ? data : (data.items || data.menuItems || []);

      setMenus(prev => ({
        ...prev,
        [cafeId]: menuList
      }));
    } catch (err) {
      console.error("Menu fetch error:", err);
      setMenus(prev => ({
        ...prev,
        [cafeId]: []
      }));
    }
  };

  // ── TOAST ───────────────────────────────────────
  const showToast = useCallback((title, msg, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  // ── LOGIN ───────────────────────────────────────
  async function login(email, password) {
    try {
      const res = await fetch(`${BASE_URL}/AuthLogin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setCurrentUser(data.user);
      localStorage.setItem("queueless_user", JSON.stringify(data.user));
      return { user: data.user };
    } catch (err) {
      console.error(err);
      return { error: "Login failed" };
    }
  }

  // ── REGISTER ────────────────────────────────────
  async function register(formData, role) {
    try {
      const res = await fetch(`${BASE_URL}/Register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...formData,
          role
        })
      });

      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setCurrentUser(data.user);
      localStorage.setItem("queueless_user", JSON.stringify(data.user));
      return { user: data.user };
    } catch (err) {
      console.error(err);
      return { error: "Register failed" };
    }
  }

  // ── LOGOUT ──────────────────────────────────────
  function logout() {
  setCurrentUser(null);
  setOrders([]);
  localStorage.removeItem("queueless_user");
}

  // ── STUDENT ORDERS ──────────────────────────────
  async function loadStudentOrders(studentId) {
    try {
      const res = await fetch(`${BASE_URL}/GetOrders?role=student&studentId=${studentId}`);
      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setOrders(data.orders || []);
      return { orders: data.orders || [] };
    } catch (err) {
      console.error("Student orders fetch error:", err);
      return { error: "Failed to load student orders" };
    }
  }

  // ── VENDOR ORDERS ───────────────────────────────
  async function loadVendorOrders(cafeId) {
    try {
      const res = await fetch(`${BASE_URL}/GetOrders?role=vendor&cafeId=${cafeId}`);
      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setOrders(data.orders || []);
      return { orders: data.orders || [] };
    } catch (err) {
      console.error("Vendor orders fetch error:", err);
      return { error: "Failed to load vendor orders" };
    }
  }

  // ── PLACE ORDER ─────────────────────────────────
  async function placeOrder(cafeId, cartItems, cafeName) {
    try {
      const res = await fetch(`${BASE_URL}/placeOrder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          cafeId,
          cafeName,
          studentId: currentUser.id,
          studentName: currentUser.name,
          items: cartItems.map(item => ({
            name: item.name,
            price: item.price,
            qty: item.qty,
            emoji: item.emoji || '🍽️'
          }))
        })
      });

      const data = await res.json();

      if (!res.ok) {
        console.error(data);
        return { error: data.error };
      }

      setOrders(prev => [...prev, data.order]);
      showToast("Order placed!", `Token: ${data.order.token}`);

      return data.order;
    } catch (err) {
      console.error("Order error:", err);
      return { error: "Failed to place order" };
    }
  }

  // ── UPDATE ORDER STATUS (BACKEND) ───────────────
  async function updateOrderStatus(orderId, cafeId, newStatus) {
    try {
      const res = await fetch(`${BASE_URL}/UpdateOrderStatus`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          orderId,
          cafeId,
          newStatus   // ✅ match backend
        })
      });

      const data = await res.json();

      if (!res.ok) {
        console.error(data);
        return { error: data.error };
      }

      setOrders(prev =>
        prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
      );

      return { order: data.order };
    } catch (err) {
      console.error("Update order error:", err);
      return { error: "Failed to update order status" };
    }
  }

  // ── MENU MANAGEMENT (BACKEND) ───────────────────
  async function addMenuItem(cafeId, item) {
    try {
      const res = await fetch(`${BASE_URL}/AddMenuItem`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          cafeId,
          ...item
        })
      });

      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setMenus(prev => ({
        ...prev,
        [cafeId]: [...(prev[cafeId] || []), data.item]
      }));

      showToast('✅ Item Added', `"${item.name}" is now on your menu!`);
      return { item: data.item };
    } catch (err) {
      console.error(err);
      return { error: "Failed to add menu item" };
    }
  }

  async function toggleMenuItemAvailability(cafeId, itemId) {
    try {
      const res = await fetch(`${BASE_URL}/ToggleMenuItemAvailability`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ cafeId, itemId })
      });

      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setMenus(prev => ({
        ...prev,
        [cafeId]: (prev[cafeId] || []).map(i =>
          i.id === itemId ? data.item : i
        )
      }));

      return { item: data.item };
    } catch (err) {
      console.error(err);
      return { error: "Failed to update item availability" };
    }
  }

  async function deleteMenuItem(cafeId, itemId) {
    try {
      const res = await fetch(`${BASE_URL}/DeleteMenuItem`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ cafeId, itemId })
      });

      const data = await res.json();

      if (!res.ok) {
        return { error: data.error };
      }

      setMenus(prev => ({
        ...prev,
        [cafeId]: (prev[cafeId] || []).filter(i => i.id !== itemId)
      }));

      showToast('🗑️ Item Removed', 'Menu item deleted');
      return { success: true };
    } catch (err) {
      console.error(err);
      return { error: "Failed to delete menu item" };
    }
  }
  async function verifyOrderPickup(orderId, cafeId) {
  try {
    const res = await fetch(`${BASE_URL}/VerifyOrderPickup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ orderId, cafeId })
    });

    const data = await res.json();

    if (!res.ok) {
      return { error: data.error };
    }

    setOrders(prev =>
      prev.map(o => {
        if (o.id === data.order.id) return data.order;
        if (data.nextOrder && o.id === data.nextOrder.id) return data.nextOrder;
        return o;
      })
    );

    showToast("✅ Pickup Verified", "Order completed successfully");
    return data;
  } catch (err) {
    console.error(err);
    return { error: "Pickup verification failed" };
  }
}

  const value = {
    currentUser,
    cafeterias,
    menus,
    orders,
    toasts,
    login,
    register,
    logout,
    loadMenu,
    placeOrder,
    loadStudentOrders,
    loadVendorOrders,
    updateOrderStatus,
    addMenuItem,
    toggleMenuItemAvailability,
    deleteMenuItem,
    showToast,
    verifyOrderPickup
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}