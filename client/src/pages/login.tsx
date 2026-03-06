import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  GraduationCap,
  AlertCircle,
  Loader2,
  BookOpen,
  Award,
  TrendingUp,
  Users,
  Brain,
  Trophy,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion, AnimatePresence } from "framer-motion";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

/* ── Floating icon data for the hero panel ── */
const floatingIcons = [
  { Icon: BookOpen, x: "15%", y: "20%", delay: 0, size: 28 },
  { Icon: Award, x: "75%", y: "15%", delay: 1.2, size: 24 },
  { Icon: Brain, x: "60%", y: "70%", delay: 0.6, size: 26 },
  { Icon: Trophy, x: "25%", y: "75%", delay: 1.8, size: 22 },
  { Icon: TrendingUp, x: "80%", y: "45%", delay: 2.4, size: 20 },
  { Icon: Sparkles, x: "40%", y: "35%", delay: 0.3, size: 18 },
];

/* ── Stats for the hero panel ── */
const stats = [
  { label: "Active Learners", value: "12,000+", icon: Users },
  { label: "Courses", value: "500+", icon: BookOpen },
  { label: "Completion Rate", value: "98%", icon: TrendingUp },
];

/* ── Rotating testimonials ── */
const testimonials = [
  {
    quote: "LearnHub transformed our onboarding — new hires ramp up 3× faster.",
    author: "Sarah Chen",
    role: "VP of People Operations",
  },
  {
    quote: "The learning paths keep our team certified and ahead of compliance.",
    author: "Michael Torres",
    role: "Director of Training",
  },
  {
    quote: "Engagement scores went through the roof after we rolled this out.",
    author: "Priya Kapoor",
    role: "Chief Learning Officer",
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  /* Rotate testimonials every 5s */
  useEffect(() => {
    const timer = setInterval(
      () => setTestimonialIdx((i) => (i + 1) % testimonials.length),
      5000
    );
    return () => clearInterval(timer);
  }, []);

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    setIsLoading(true);
    try {
      await login(data.username, data.password);
    } catch (err) {
      setError("Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* ─── Left Hero Panel ─── */}
      <div className="relative hidden lg:flex lg:w-[55%] flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-800 text-white p-10 xl:p-14">
        {/* Gradient mesh overlay */}
        <div className="absolute inset-0 opacity-30 login-mesh-bg" />

        {/* Floating icons */}
        {floatingIcons.map(({ Icon, x, y, delay, size }, i) => (
          <motion.div
            key={i}
            className="absolute text-white/[0.12]"
            style={{ left: x, top: y }}
            animate={{ y: [0, -18, 0], rotate: [0, 8, -8, 0] }}
            transition={{
              duration: 6,
              repeat: Infinity,
              delay,
              ease: "easeInOut",
            }}
          >
            <Icon size={size} strokeWidth={1.5} />
          </motion.div>
        ))}

        {/* Top: Brand */}
        <motion.div
          className="relative z-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="h-11 w-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="text-xl font-bold tracking-tight">LearnHub</span>
          </div>
          <p className="text-sm text-white/60 ml-14">Enterprise Learning Platform</p>
        </motion.div>

        {/* Center: Headline + Testimonial */}
        <motion.div
          className="relative z-10 space-y-8"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
        >
          <div className="space-y-3">
            <h2 className="text-3xl xl:text-4xl font-bold leading-tight">
              Empower your workforce
              <br />
              with smarter learning.
            </h2>
            <p className="text-base text-white/70 max-w-md leading-relaxed">
              Deliver engaging courses, track progress in real time, and drive
              measurable outcomes across your entire organisation.
            </p>
          </div>

          {/* Testimonial carousel */}
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10 max-w-md">
            <AnimatePresence mode="wait">
              <motion.div
                key={testimonialIdx}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.4 }}
              >
                <p className="text-sm leading-relaxed italic text-white/90 mb-3">
                  "{testimonials[testimonialIdx].quote}"
                </p>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-semibold">
                    {testimonials[testimonialIdx].author
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{testimonials[testimonialIdx].author}</p>
                    <p className="text-xs text-white/50">{testimonials[testimonialIdx].role}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
            {/* Dots */}
            <div className="flex gap-1.5 mt-4">
              {testimonials.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setTestimonialIdx(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === testimonialIdx ? "w-6 bg-white/80" : "w-1.5 bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Bottom: Stats strip */}
        <motion.div
          className="relative z-10 flex gap-6 xl:gap-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          {stats.map(({ label, value, icon: StatIcon }, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-white/10 flex items-center justify-center">
                <StatIcon className="h-5 w-5 text-white/70" />
              </div>
              <div>
                <p className="text-lg font-bold">{value}</p>
                <p className="text-xs text-white/50">{label}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* ─── Mobile Hero Header (visible < lg) ─── */}
      <div className="lg:hidden bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-800 text-white px-6 py-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">LearnHub</span>
        </div>
        <p className="text-xl font-semibold mt-3">Empower your workforce with smarter learning.</p>
        <p className="text-sm text-white/60 mt-1">Enterprise Learning Platform</p>
      </div>

      {/* ─── Right Form Panel ─── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-background">
        <motion.div
          className="w-full max-w-[420px] space-y-8"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="text-muted-foreground">
              Sign in to continue your learning journey
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">Username</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter your username"
                        className="h-11"
                        {...field}
                        data-testid="input-username"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Enter your password"
                        className="h-11"
                        {...field}
                        data-testid="input-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full h-11 text-base font-medium gap-2 group"
                disabled={isLoading}
                data-testid="button-sign-in"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>
            </form>
          </Form>

          <p className="text-center text-xs text-muted-foreground pt-4">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
        </motion.div>
      </div>
    </div>
  );
}
