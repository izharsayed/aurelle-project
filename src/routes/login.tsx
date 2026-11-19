import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate, useSearch, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Heart,
  KeyRound,
  Lock,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useCustomer } from "@/context/customer-context";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface LoginSearch {
  redirect?: string;
}

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  component: LoginPage,
});

const INDIAN_STATES = [
  "Rajasthan",
  "Maharashtra",
  "Delhi",
  "Karnataka",
  "Gujarat",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
  "Haryana",
  "Punjab",
  "Madhya Pradesh",
  "Kerala",
  "Andhra Pradesh",
  "Bihar",
  "Odisha",
  "Assam",
  "Goa",
  "Jammu & Kashmir",
];

function LoginPage() {
  const { redirect } = useSearch({ from: "/login" });
  const navigate = useNavigate();
  const { isLoggedIn, customer, sendOtp, verifyOtp, updateProfile } = useCustomer();

  // Redirect if already logged in and profile is complete
  useEffect(() => {
    if (isLoggedIn && customer?.fullName) {
      navigate({ to: redirect || "/account" });
    }
  }, [isLoggedIn, customer, navigate, redirect]);

  // Auth Steps: "phone" | "otp" | "profile"
  const [step, setStep] = useState<"phone" | "otp" | "profile">("phone");
  const [mobileNumber, setMobileNumber] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);

  // OTP Digits (6 boxes)
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Profile Form (For new patrons)
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Jaipur");
  const [state, setState] = useState("Rajasthan");
  const [pincode, setPincode] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  // Countdown timer for OTP resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [resendCooldown]);

  // Focus first OTP box on entering OTP step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => inputRefs.current[0]?.focus(), 150);
    }
  }, [step]);

  // Handle phone submission
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setPhoneError(null);

    const clean = mobileNumber.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setPhoneError("Please enter a valid 10-digit Indian mobile number (e.g. 9829012345).");
      return;
    }

    setIsSendingOtp(true);
    const result = await sendOtp(clean);
    setIsSendingOtp(false);

    if (result.success) {
      setStep("otp");
      setResendCooldown(result.resendInSeconds || 25);
      if (result.sandbox && result.debugOtp) {
        setSandboxCode(result.debugOtp);
      } else {
        setSandboxCode(null);
      }
      toast.success(result.message, {
        description: `Code dispatched to +91 ${clean}`,
      });
    } else {
      setPhoneError(result.message);
      toast.error(result.message);
    }
  };

  // Handle OTP digit entry
  const handleDigitChange = (index: number, val: string) => {
    const char = val.replace(/\D/g, "").slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);
    setOtpError(null);

    // Auto-advance
    if (char && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits entered
    if (char && index === 5 && newDigits.every((d) => d !== "")) {
      executeVerifyOtp(newDigits.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const newDigits = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pasted[i] || "";
    }
    setOtpDigits(newDigits);

    if (pasted.length === 6) {
      inputRefs.current[5]?.focus();
      executeVerifyOtp(pasted);
    } else if (pasted.length > 0) {
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  const executeVerifyOtp = async (code: string) => {
    if (code.length !== 6) {
      setOtpError("Please enter all 6 digits.");
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError(null);

    const clean = mobileNumber.replace(/\D/g, "");
    const result = await verifyOtp(clean, code);
    setIsVerifyingOtp(false);

    if (result.success) {
      // Check if existing profile already has name
      if (result.customer?.fullName && result.customer.fullName.trim().length > 1) {
        toast.success(`Welcome back, ${result.customer.fullName}!`, {
          description: "Accessing your Zarika royal vault...",
        });
        navigate({ to: redirect || "/account" });
      } else {
        // Needs profile setup
        setStep("profile");
        toast.success("Mobile verified! Please set up your royal profile.");
      }
    } else {
      setOtpError(result.message);
      toast.error(result.message);
    }
  };

  // Quick fill sandbox code
  const fillSandboxCode = () => {
    const code = sandboxCode || "123456";
    const digits = code.split("");
    setOtpDigits(digits);
    executeVerifyOtp(code);
  };

  // Handle Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      errs.fullName = "Please enter your full legal name.";
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address for order invoices.";
    }

    if (pincode.trim() && !/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      errs.pincode = "Please enter a valid 6-digit postal pincode.";
    }

    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }

    setIsSavingProfile(true);
    const res = await updateProfile({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
    });
    setIsSavingProfile(false);

    if (res.success) {
      toast.success(`Welcome to Zarika, ${fullName.trim()}!`, {
        description: "Your royal account has been initialized.",
      });
      navigate({ to: redirect || "/account" });
    } else {
      toast.error(res.error || "Failed to save profile. Please try again.");
    }
  };

  return (
    <div className="min-h-[85vh] bg-sand/30 py-8 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-5xl bg-card border border-border rounded-xl shadow-soft overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
        {/* Left Column: Royal Heritage Editorial Branding */}
        <div className="lg:col-span-5 bg-ink p-8 sm:p-10 text-ink-foreground flex flex-col justify-between relative overflow-hidden">
          {/* Subtle Royal Damask / Geometric Background Ornament */}
          <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#C5A265_1px,transparent_1px)] [background-size:16px_16px]" />

          <div className="relative z-10">
            {/* Heritage Monogram */}
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-gold/15 border border-gold/40 text-gold">
                <Crown className="size-5" />
              </div>
              <div>
                <p className="font-serif text-2xl tracking-[0.24em] uppercase text-white font-light">
                  Zarika
                </p>
                <p className="text-[0.62rem] tracking-[0.26em] uppercase text-gold font-medium">
                  Jaipur Fine Jewelry
                </p>
              </div>
            </div>

            <div className="mt-12 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 border border-gold/30 text-[0.68rem] tracking-widest uppercase text-gold font-medium">
                <Sparkles className="size-3" />
                Royal Patron Membership
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-white font-normal leading-tight">
                Step into Royal Splendor & Jaipur Artistry
              </h1>
              <p className="text-sm text-ink-foreground/80 leading-relaxed font-light">
                Sign in to your Zarika account to seamlessly track heirloom orders, manage saved
                palatial addresses, and enjoy verified VIP privileges.
              </p>
            </div>

            {/* Privilege Bullets */}
            <div className="mt-10 space-y-3.5 pt-6 border-t border-white/10">
              <div className="flex items-start gap-3">
                <div className="size-5 rounded-full bg-gold/20 flex items-center justify-center shrink-0 mt-0.5 text-gold">
                  <Package className="size-3" />
                </div>
                <div>
                  <p className="text-xs font-medium text-white">Live Courier Tracking</p>
                  <p className="text-[0.72rem] text-ink-foreground/70">
                    Real-time Shiprocket, Delhivery & BlueDart tracking links.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="size-5 rounded-full bg-gold/20 flex items-center justify-center shrink-0 mt-0.5 text-gold">
                  <MessageCircle className="size-3" />
                </div>
                <div>
                  <p className="text-xs font-medium text-white">Instant WhatsApp OTP</p>
                  <p className="text-[0.72rem] text-ink-foreground/70">
                    Zero passwords to remember. One-tap secure verification code.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="size-5 rounded-full bg-gold/20 flex items-center justify-center shrink-0 mt-0.5 text-gold">
                  <Heart className="size-3" />
                </div>
                <div>
                  <p className="text-xs font-medium text-white">Saved Treasures & Invoices</p>
                  <p className="text-[0.72rem] text-ink-foreground/70">
                    Synchronized wishlist and downloadable luxury tax invoices.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-8 mt-6 border-t border-white/10 flex items-center justify-between text-[0.7rem] text-ink-foreground/60">
            <span>Jaipur Artisan Atelier</span>
            <span>Est. 2026</span>
          </div>
        </div>

        {/* Right Column: Authentication Card Forms */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          {/* STEP 1: ENTER PHONE NUMBER */}
          {step === "phone" && (
            <div className="max-w-md mx-auto w-full space-y-6">
              <div>
                <span className="text-[0.68rem] tracking-[0.24em] uppercase text-gold font-semibold">
                  Client Portal
                </span>
                <h2 className="font-serif text-3xl text-foreground font-normal mt-1">
                  Sign In / Register
                </h2>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  Enter your 10-digit mobile number. We will send a secure verification code via
                  WhatsApp.
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="mobile-input"
                    className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
                  >
                    WhatsApp Mobile Number
                  </label>
                  <div className="relative flex rounded-md border border-input focus-within:border-gold focus-within:ring-1 focus-within:ring-gold bg-background transition-all">
                    <div className="flex items-center gap-1.5 px-3.5 border-r border-border text-xs font-medium text-foreground bg-muted/30">
                      <span className="text-base leading-none">🇮🇳</span>
                      <span>+91</span>
                    </div>
                    <input
                      id="mobile-input"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="98290 12345"
                      value={mobileNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setMobileNumber(val);
                        if (phoneError) setPhoneError(null);
                      }}
                      className="w-full px-3.5 py-3 text-base text-foreground placeholder:text-muted-foreground/50 focus:outline-hidden"
                      maxLength={10}
                      autoFocus
                    />
                    {mobileNumber.length === 10 && (
                      <div className="flex items-center pr-3.5 text-emerald-600">
                        <CheckCircle2 className="size-5" />
                      </div>
                    )}
                  </div>
                  {phoneError ? (
                    <p className="text-xs text-destructive mt-1.5">{phoneError}</p>
                  ) : (
                    <p className="text-[0.72rem] text-muted-foreground mt-1.5 flex items-center gap-1.5">
                      <Lock className="size-3 text-muted-foreground/70" />
                      Your mobile number is securely kept private and never shared.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSendingOtp || mobileNumber.replace(/\D/g, "").length !== 10}
                  className={cn(
                    "w-full py-3 px-4 rounded-md text-xs font-medium uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer",
                    mobileNumber.replace(/\D/g, "").length === 10
                      ? "bg-ink text-ink-foreground hover:bg-gold hover:text-white shadow-soft"
                      : "bg-muted text-muted-foreground cursor-not-allowed",
                  )}
                >
                  {isSendingOtp ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      <span>Sending WhatsApp Code...</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle className="size-4" />
                      <span>Get WhatsApp Code</span>
                      <ArrowRight className="size-3.5" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-border/60 text-center">
                <p className="text-[0.72rem] text-muted-foreground">
                  By signing in, you agree to Zarika's{" "}
                  <Link to="/faq" className="underline hover:text-foreground">
                    Terms & Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: ENTER 6-DIGIT OTP */}
          {step === "otp" && (
            <div className="max-w-md mx-auto w-full space-y-6">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtpDigits(["", "", "", "", "", ""]);
                    setOtpError(null);
                  }}
                  className="text-xs text-muted-foreground hover:text-gold flex items-center gap-1 mb-2 cursor-pointer transition-colors"
                >
                  ← Change Number
                </button>
                <h2 className="font-serif text-3xl text-foreground font-normal">
                  Verify WhatsApp Code
                </h2>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  We sent a 6-digit code to WhatsApp number{" "}
                  <strong className="text-foreground font-semibold">+91 {mobileNumber}</strong>.
                </p>
              </div>

              {/* Sandbox Code Banner for Seamless Instant Testing */}
              {sandboxCode && (
                <div className="p-3.5 rounded-lg border border-gold/40 bg-sand/60 text-xs text-foreground flex items-center justify-between gap-3 animate-in fade-in">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded-full bg-gold/20 text-gold shrink-0">
                      <KeyRound className="size-3.5" />
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Sandbox Test Mode</p>
                      <p className="text-[0.7rem] text-muted-foreground">
                        Your test verification code is{" "}
                        <span className="font-mono font-bold text-foreground text-sm tracking-wider">
                          {sandboxCode}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={fillSandboxCode}
                    className="px-2.5 py-1 text-[0.7rem] font-medium uppercase tracking-wider bg-ink text-ink-foreground rounded-sm hover:bg-gold hover:text-white transition-colors cursor-pointer"
                  >
                    Auto-Fill
                  </button>
                </div>
              )}

              {/* 6 Digit Input Boxes */}
              <div className="space-y-4">
                <div className="flex justify-between gap-2 sm:gap-3">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      onPaste={handlePaste}
                      className={cn(
                        "w-11 h-13 sm:w-13 sm:h-15 text-center text-xl sm:text-2xl font-serif font-semibold rounded-md border bg-background transition-all focus:outline-hidden",
                        digit
                          ? "border-gold bg-gold/5 text-foreground shadow-xs"
                          : "border-input text-foreground focus:border-gold focus:ring-1 focus:ring-gold",
                      )}
                    />
                  ))}
                </div>

                {otpError && (
                  <p className="text-xs text-destructive text-center">{otpError}</p>
                )}

                <button
                  type="button"
                  disabled={isVerifyingOtp || otpDigits.some((d) => d === "")}
                  onClick={() => executeVerifyOtp(otpDigits.join(""))}
                  className={cn(
                    "w-full py-3 px-4 rounded-md text-xs font-medium uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer mt-2",
                    otpDigits.every((d) => d !== "")
                      ? "bg-ink text-ink-foreground hover:bg-gold hover:text-white shadow-soft"
                      : "bg-muted text-muted-foreground cursor-not-allowed",
                  )}
                >
                  {isVerifyingOtp ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      <span>Verifying Code...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-4" />
                      <span>Verify & Continue</span>
                      <ArrowRight className="size-3.5" />
                    </>
                  )}
                </button>
              </div>

              {/* Resend Cooldown */}
              <div className="pt-2 text-center">
                {resendCooldown > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Resend code in{" "}
                    <span className="font-semibold text-foreground font-mono">
                      {resendCooldown}s
                    </span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    className="text-xs font-medium text-gold hover:underline cursor-pointer"
                  >
                    Didn't receive code? Resend via WhatsApp
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: NEW PATRON PROFILE SETUP */}
          {step === "profile" && (
            <div className="max-w-md mx-auto w-full space-y-6">
              <div>
                <div className="inline-flex items-center gap-1 text-[0.68rem] tracking-[0.2em] uppercase text-emerald-600 font-semibold mb-1">
                  <CheckCircle2 className="size-3.5" />
                  <span>Phone Verified</span>
                </div>
                <h2 className="font-serif text-3xl text-foreground font-normal">
                  Welcome to Zarika
                </h2>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  Please enter your name and email to personalize your royal jewelry experience and
                  receive tax invoices.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label
                    htmlFor="full-name"
                    className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="full-name"
                    type="text"
                    required
                    placeholder="e.g. Maharani Gayatri Devi"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (profileErrors["fullName"]) {
                        setProfileErrors((prev) => ({ ...prev, fullName: "" }));
                      }
                    }}
                    className={cn(
                      "w-full px-3.5 py-2.5 text-sm rounded-md border bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-hidden transition-all",
                      profileErrors["fullName"]
                        ? "border-destructive focus:ring-1 focus:ring-destructive"
                        : "border-input focus:border-gold focus:ring-1 focus:ring-gold",
                    )}
                    autoFocus
                  />
                  {profileErrors["fullName"] && (
                    <p className="text-xs text-destructive mt-1">{profileErrors["fullName"]}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email-address"
                    className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1"
                  >
                    Email Address *
                  </label>
                  <input
                    id="email-address"
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (profileErrors["email"]) {
                        setProfileErrors((prev) => ({ ...prev, email: "" }));
                      }
                    }}
                    className={cn(
                      "w-full px-3.5 py-2.5 text-sm rounded-md border bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-hidden transition-all",
                      profileErrors["email"]
                        ? "border-destructive focus:ring-1 focus:ring-destructive"
                        : "border-input focus:border-gold focus:ring-1 focus:ring-gold",
                    )}
                  />
                  {profileErrors["email"] && (
                    <p className="text-xs text-destructive mt-1">{profileErrors["email"]}</p>
                  )}
                </div>

                <div className="pt-2 border-t border-border/60">
                  <p className="text-xs font-medium text-foreground mb-3 flex items-center gap-1.5">
                    <span>Default Delivery Address</span>
                    <span className="text-[0.65rem] text-muted-foreground font-normal">
                      (Optional - can be updated anytime)
                    </span>
                  </p>

                  <div className="space-y-3">
                    <div>
                      <input
                        type="text"
                        placeholder="Street Address, House/Apartment No."
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="City"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                      />
                      <input
                        type="text"
                        placeholder="Pincode (6 digits)"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                        className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <select
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden cursor-pointer"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="w-full mt-4 py-3 px-4 rounded-md text-xs font-medium uppercase tracking-widest bg-ink text-ink-foreground hover:bg-gold hover:text-white shadow-soft transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSavingProfile ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <>
                      <Crown className="size-4" />
                      <span>Complete & Enter Zarika</span>
                      <ArrowRight className="size-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
