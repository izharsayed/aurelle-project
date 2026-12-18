import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CustomerProfile, Order, SavedAddress } from "@/data/types";
import { useStore } from "./store-context";
import { toast } from "sonner";

const AUTH_STORAGE_KEY = "zarika.customer.auth";

interface AuthStorageData {
  token: string;
  customer: CustomerProfile;
  expiresAt: number;
}

interface CustomerContextType {
  customer: CustomerProfile | null;
  token: string | null;
  isLoading: boolean;
  isLoggedIn: boolean;
  orders: Order[];
  ordersLoading: boolean;

  sendOtp: (mobileNumber: string) => Promise<{
    success: boolean;
    message: string;
    sandbox: boolean;
    debugOtp?: string;
    resendInSeconds?: number;
  }>;

  verifyOtp: (
    mobileNumber: string,
    otp: string,
  ) => Promise<{
    success: boolean;
    isNewUser: boolean;
    message: string;
    customer?: CustomerProfile;
  }>;

  updateProfile: (
    updates: Partial<CustomerProfile>,
  ) => Promise<{ success: boolean; error?: string }>;

  saveAddress: (
    address: Omit<SavedAddress, "id"> & { id?: string },
  ) => Promise<{ success: boolean; addresses?: SavedAddress[] }>;

  deleteAddress: (
    addressId: string,
  ) => Promise<{ success: boolean; addresses?: SavedAddress[] }>;

  fetchOrders: () => Promise<void>;
  logout: () => void;
}

const CustomerContext = createContext<CustomerContextType | null>(null);

export function CustomerProvider({ children }: { children: ReactNode }) {
  const { wishlist, setWishlistIds } = useStore();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const syncedCustomerIdRef = useRef<string | null>(null);
  const lastSyncedWishlistJsonRef = useRef<string>("");

  // Initialize from localStorage on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed: AuthStorageData = JSON.parse(raw);
        if (parsed.token && parsed.expiresAt > Date.now()) {
          setToken(parsed.token);
          setCustomer(parsed.customer);

          // Silently verify/refresh customer profile from server
          fetch("/api/customer/me", {
            headers: { Authorization: `Bearer ${parsed.token}` },
          })
            .then((res) => {
              if (res.ok) return res.json();
              if (res.status === 401) {
                // Token invalidated
                window.localStorage.removeItem(AUTH_STORAGE_KEY);
                setToken(null);
                setCustomer(null);
              }
              return null;
            })
            .then((data) => {
              if (data?.customer) {
                setCustomer(data.customer);
                window.localStorage.setItem(
                  AUTH_STORAGE_KEY,
                  JSON.stringify({ ...parsed, customer: data.customer }),
                );
              }
            })
            .catch(() => {});
        } else {
          window.localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      }
    } catch {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const sendOtp = useCallback(async (mobileNumber: string) => {
    try {
      const res = await fetch("/api/auth/send-whatsapp-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobileNumber }),
      });
      const data = await res.json();
      return {
        success: Boolean(data.success),
        message: data.message || "Unable to send verification code.",
        sandbox: Boolean(data.sandbox),
        debugOtp: data.debugOtp,
        resendInSeconds: data.resendInSeconds,
      };
    } catch {
      return {
        success: false,
        message: "Network error while connecting to WhatsApp authentication service.",
        sandbox: false,
      };
    }
  }, []);

  const verifyOtp = useCallback(async (mobileNumber: string, otp: string) => {
    try {
      const res = await fetch("/api/auth/verify-whatsapp-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobileNumber, otp }),
      });
      const data = await res.json();

      if (res.ok && data.success && data.token) {
        const sessionData: AuthStorageData = {
          token: data.token,
          customer: data.customer,
          expiresAt: data.expiresAt || Date.now() + 30 * 24 * 60 * 60 * 1000,
        };

        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionData));
        setToken(data.token);
        setCustomer(data.customer);

        return {
          success: true,
          isNewUser: Boolean(data.isNewUser),
          message: data.message || "Logged in successfully!",
          customer: data.customer,
        };
      }

      return {
        success: false,
        isNewUser: false,
        message: data.message || data.error || "Incorrect code. Please try again.",
      };
    } catch {
      return {
        success: false,
        isNewUser: false,
        message: "Failed to verify code. Please check your internet connection.",
      };
    }
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<CustomerProfile>) => {
      if (!token) return { success: false, error: "Not authenticated" };

      try {
        const res = await fetch("/api/customer/me", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updates),
        });

        const data = await res.json();
        if (res.ok && data.success && data.customer) {
          setCustomer(data.customer);
          const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
          if (raw) {
            const current = JSON.parse(raw);
            window.localStorage.setItem(
              AUTH_STORAGE_KEY,
              JSON.stringify({ ...current, customer: data.customer }),
            );
          }
          return { success: true };
        }

        return { success: false, error: data.error || "Failed to update profile." };
      } catch {
        return { success: false, error: "Network error updating customer profile." };
      }
    },
    [token],
  );

  const saveAddress = useCallback(
    async (address: Omit<SavedAddress, "id"> & { id?: string }) => {
      if (!token) return { success: false };

      try {
        const res = await fetch("/api/customer/addresses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(address),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setCustomer((prev) =>
            prev
              ? {
                  ...prev,
                  addresses: data.addresses,
                  defaultAddressId: data.defaultAddressId,
                }
              : prev,
          );
          return { success: true, addresses: data.addresses };
        }
        return { success: false };
      } catch {
        return { success: false };
      }
    },
    [token],
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!token) return { success: false };

      try {
        const res = await fetch(`/api/customer/addresses/${addressId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setCustomer((prev) =>
            prev
              ? {
                  ...prev,
                  addresses: data.addresses,
                }
              : prev,
          );
          return { success: true, addresses: data.addresses };
        }
        return { success: false };
      } catch {
        return { success: false };
      }
    },
    [token],
  );

  const fetchOrders = useCallback(async () => {
    if (!token) {
      setOrders([]);
      return;
    }

    setOrdersLoading(true);
    try {
      const res = await fetch("/api/customer/orders", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.orders)) {
        setOrders(data.orders);
      }
    } catch {
      // ignore
    } finally {
      setOrdersLoading(false);
    }
  }, [token]);

  const logout = useCallback(() => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    syncedCustomerIdRef.current = null;
    lastSyncedWishlistJsonRef.current = "";
    setToken(null);
    setCustomer(null);
    setOrders([]);
    toast.success("Signed out of your Zarika Royal Account.");
  }, []);

  // Two-way wishlist sync between local device and Firestore customer profile
  useEffect(() => {
    if (!token || !customer?.id) return;

    // Initial merge when logging into a customer account
    if (syncedCustomerIdRef.current !== customer.id) {
      syncedCustomerIdRef.current = customer.id;
      const serverList = Array.isArray(customer.wishlist) ? customer.wishlist : [];
      const merged = Array.from(new Set([...serverList, ...wishlist]));
      const mergedJson = JSON.stringify(merged);
      lastSyncedWishlistJsonRef.current = mergedJson;

      if (mergedJson !== JSON.stringify(wishlist)) {
        setWishlistIds(merged);
      }

      if (mergedJson !== JSON.stringify(serverList)) {
        fetch("/api/customer/me", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ wishlist: merged }),
        }).catch(() => {});
      }
      return;
    }

    // Subsequent changes pushed to Firestore (debounced)
    const currentJson = JSON.stringify(wishlist);
    if (currentJson === lastSyncedWishlistJsonRef.current) return;

    const timer = window.setTimeout(() => {
      lastSyncedWishlistJsonRef.current = currentJson;
      fetch("/api/customer/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ wishlist }),
      }).catch(() => {});
    }, 500);

    return () => window.clearTimeout(timer);
  }, [token, customer?.id, customer?.wishlist, wishlist, setWishlistIds]);

  return (
    <CustomerContext.Provider
      value={{
        customer,
        token,
        isLoading,
        isLoggedIn: Boolean(token && customer?.phoneVerified),
        orders,
        ordersLoading,
        sendOtp,
        verifyOtp,
        updateProfile,
        saveAddress,
        deleteAddress,
        fetchOrders,
        logout,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error("useCustomer must be used within a CustomerProvider");
  }
  return context;
}
